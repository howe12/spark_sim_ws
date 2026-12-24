import os

from ament_index_python.packages import get_package_prefix, get_package_share_directory
from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument, ExecuteProcess, IncludeLaunchDescription, SetEnvironmentVariable
from launch.conditions import IfCondition
from launch.launch_description_sources import PythonLaunchDescriptionSource
from launch.substitutions import Command, LaunchConfiguration
from launch_ros.actions import Node
from launch_ros.descriptions import ParameterValue


def generate_launch_description():
    pkg_share = get_package_share_directory('spark_gazebo')
    gazebo_ros_share = get_package_share_directory('gazebo_ros')

    xacro_file = os.path.join(pkg_share, 'urdf', 'spark_gazebo.urdf.xacro')
    default_world = os.path.join(pkg_share, 'worlds', 'spark_classroom.world')
    rviz_config = os.path.join(get_package_share_directory('spark_description'), 'rviz', 'urdf.rviz')

    world = LaunchConfiguration('world')
    gui = LaunchConfiguration('gui')
    rviz = LaunchConfiguration('rviz')
    teleop = LaunchConfiguration('teleop')
    verbose = LaunchConfiguration('verbose')
    use_sim_time = LaunchConfiguration('use_sim_time')
    x = LaunchConfiguration('x')
    y = LaunchConfiguration('y')
    z = LaunchConfiguration('z')
    yaw = LaunchConfiguration('yaw')
    cmd_vel_timeout = LaunchConfiguration('cmd_vel_timeout')
    teleop_speed = LaunchConfiguration('teleop_speed')
    teleop_turn = LaunchConfiguration('teleop_turn')

    camera = LaunchConfiguration('camera')
    robot_description = ParameterValue(
        Command(['xacro ', xacro_file, ' camera:=', camera]), value_type=str)

    declared_arguments = [
        DeclareLaunchArgument('camera', default_value='false',
                              description='Enable simulated D435 depth camera'),
        DeclareLaunchArgument('world', default_value=default_world,
                              description='Gazebo world file (absolute path)'),
        DeclareLaunchArgument('gui', default_value='true',
                              description='Start gzclient'),
        DeclareLaunchArgument('rviz', default_value='true',
                              description='Start RViz2 with robot model/TF'),
        DeclareLaunchArgument('teleop', default_value='true',
                              description='Open a keyboard teleop terminal'),
        DeclareLaunchArgument('verbose', default_value='false',
                              description='Run gzserver with --verbose'),
        DeclareLaunchArgument('use_sim_time', default_value='true',
                              description='Use Gazebo /clock'),
        DeclareLaunchArgument('x', default_value='0.0'),
        DeclareLaunchArgument('y', default_value='-4.2'),
        DeclareLaunchArgument('z', default_value='0.02'),
        DeclareLaunchArgument('yaw', default_value='1.5708',
                              description='Initial yaw of the robot (rad, default facing +Y)'),
        DeclareLaunchArgument('cmd_vel_timeout', default_value='0.8',
                              description='Publish zero /cmd_vel if no command arrives for this many seconds (0 disables)'),
        DeclareLaunchArgument('teleop_speed', default_value='0.3',
                              description='Initial linear speed (m/s) for keyboard teleop'),
        DeclareLaunchArgument('teleop_turn', default_value='0.6',
                              description='Initial angular speed (rad/s) for keyboard teleop'),
    ]

    gzserver = IncludeLaunchDescription(
        PythonLaunchDescriptionSource(
            os.path.join(gazebo_ros_share, 'launch', 'gzserver.launch.py')),
        launch_arguments={
            'world': world,
            'verbose': verbose,
        }.items(),
    )

    gzclient = IncludeLaunchDescription(
        PythonLaunchDescriptionSource(
            os.path.join(gazebo_ros_share, 'launch', 'gzclient.launch.py')),
        condition=IfCondition(gui),
    )

    robot_state_publisher = Node(
        package='robot_state_publisher',
        executable='robot_state_publisher',
        output='screen',
        parameters=[{
            'robot_description': robot_description,
            'use_sim_time': ParameterValue(use_sim_time, value_type=bool),
        }],
    )

    # Run the spawn script with the system Python explicitly. ROS 2's
    # spawn_entity.py uses `#!/usr/bin/env python3`; when a conda environment
    # is active, that resolves to conda Python and fails with GLIBCXX errors.
    spawn_entity_script = os.path.join(
        get_package_prefix('gazebo_ros'), 'lib', 'gazebo_ros', 'spawn_entity.py')
    spawn_entity = ExecuteProcess(
        cmd=[
            '/usr/bin/python3', spawn_entity_script,
            '-topic', 'robot_description',
            '-entity', 'spark',
            '-package_to_model',
            '-x', x, '-y', y, '-z', z, '-Y', yaw,
            '-timeout', '60.0',
        ],
        output='screen',
    )

    rviz_node = Node(
        package='rviz2',
        executable='rviz2',
        output='screen',
        condition=IfCondition(rviz),
        parameters=[{'use_sim_time': ParameterValue(use_sim_time, value_type=bool)}],
        arguments=['-d', rviz_config],
    )

    models_dir = os.path.join(pkg_share, 'models')
    system_models_dir = '/usr/share/gazebo-11/models'
    # spawn_entity --package_to_model rewrites package://... to model://...,
    # which Gazebo resolves against the parent directory of each package share.
    model_paths = [
        models_dir,
        system_models_dir,
        os.path.dirname(get_package_share_directory('spark_description')),
        os.path.dirname(get_package_share_directory('realsense2_description')),
    ]
    if os.environ.get('GAZEBO_MODEL_PATH'):
        model_paths.append(os.environ['GAZEBO_MODEL_PATH'])
    gazebo_model_path = os.pathsep.join(model_paths)
    set_model_path = SetEnvironmentVariable('GAZEBO_MODEL_PATH', gazebo_model_path)

    teleop_terminal = ExecuteProcess(
        cmd=[
            'gnome-terminal', '--window', '--title=Spark Teleop', '--',
            'bash', '-lc',
            ['exec ros2 run teleop_twist_keyboard teleop_twist_keyboard',
             ' --ros-args -p speed:=', teleop_speed,
             ' -p turn:=', teleop_turn],
        ],
        output='screen',
        condition=IfCondition(teleop),
    )

    cmd_vel_watchdog = Node(
        package='spark_gazebo',
        executable='cmd_vel_watchdog.py',
        name='cmd_vel_watchdog',
        output='screen',
        parameters=[{
            'timeout': ParameterValue(cmd_vel_timeout, value_type=float),
            'use_sim_time': ParameterValue(use_sim_time, value_type=bool),
        }],
    )

    return LaunchDescription(declared_arguments + [
        set_model_path,
        gzserver,
        gzclient,
        teleop_terminal,
        robot_state_publisher,
        spawn_entity,
        rviz_node,
        cmd_vel_watchdog,
    ])
