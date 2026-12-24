import os
from ament_index_python.packages import get_package_share_directory
from launch import LaunchDescription
from launch.actions import DeclareLaunchArgument, LogInfo
from launch.conditions import IfCondition
from launch.substitutions import LaunchConfiguration
from launch_ros.actions import Node


def generate_launch_description():
    pkg_share = get_package_share_directory('spark_gazebo')
    params = os.path.join(pkg_share, 'config', 'slam_toolbox_2d.yaml')
    rviz_config = os.path.join(pkg_share, 'rviz', 'slam.rviz')
    rviz = LaunchConfiguration('rviz')

    slam = Node(
        package='slam_toolbox',
        executable='async_slam_toolbox_node',
        name='slam_toolbox',
        output='screen',
        parameters=[params],
    )

    slam_rviz = Node(
        package='rviz2',
        executable='rviz2',
        name='slam_rviz2',
        output='screen',
        arguments=['-d', rviz_config],
        parameters=[{'use_sim_time': True}],
        condition=IfCondition(rviz),
    )

    return LaunchDescription([
        DeclareLaunchArgument(
            'rviz', default_value='true',
            description='Open RViz with the SLAM map view'),
        LogInfo(msg='SLAM started. Save the map BEFORE Ctrl-C: '
                    'ros2 run spark_gazebo save_2d_map.sh [MAP_DIR] [NAME]'),
        slam,
        slam_rviz,
    ])
