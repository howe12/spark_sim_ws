# Spark 最小仿真工作区

更新时间：2026-12-22  
定位：只运行 Gazebo 仿真，不包含 Spark 硬件驱动、机械臂、真实相机/雷达驱动。

## 1. 包集合

```text
src/
├── spark_gazebo/       仿真 world、URDF、Nav2/SLAM 配置、脚本
├── spark_description/  机器人 URDF、mesh、RViz 配置
├── spark_nav_planner/  ClearancePlanner / PartialSmoother 插件
└── realsense2_description/ 仿真相机 xacro 与 mesh
```

`spark_nav_planner` 是当前 teacher 版 Nav2 参数使用的自定义 smoother。  
如果只想跑基础仿真，也可以临时改用 Nav2 默认 `SimpleSmoother`，但先不要删，避免行为变化。

## 2. 不包含的东西

```text
spark_driver        真实机器人驱动
spark_bringup       真机 bringup
spark_app           应用层
spark_teleop        真机遥控
spark-common-interfaces 非仿真必需接口
硬件 udev 规则
真实 D435/YDLidar 驱动
```

这样可以避免仿真环境依赖真实硬件。

## 3. 环境要求

```text
Ubuntu 22.04
ROS 2 Humble
Gazebo Classic 11
```

注意：要使用 Gazebo Classic 11，不是 Gazebo Sim / gz-sim。

主要软件依赖：

```text
gazebo_ros
gazebo_plugins
gazebo_msgs
robot_state_publisher
xacro
rviz2
nav2_bringup
nav2_map_server
nav2_simple_commander
slam_toolbox
cartographer_ros
rtabmap_ros
teleop_twist_keyboard
spark_description
spark_nav_planner
realsense2_description
```

## 4. 安装依赖

### 4.1 安装 apt 依赖

```bash
cd ~/spark_sim_ws
bash scripts/install_deps.sh
```

需要 RTAB-Map 时：

```bash
bash scripts/install_deps.sh --with-rtabmap
```

只查看会安装什么：

```bash
bash scripts/install_deps.sh --dry-run
```

脚本会安装：

```text
gazebo
ros-humble-gazebo-ros-pkgs
ros-humble-gazebo-plugins
ros-humble-teleop-twist-keyboard
ros-humble-nav2-bringup
ros-humble-slam-toolbox
ros-humble-cartographer-ros
```

并校验 `gazebo_ros`、`gazebo_plugins`、`gzserver` 等是否可用。  
需要 sudo，脚本会在没有 root 权限时调用 sudo。

### 4.2 构建工作区

```bash
cd ~/spark_sim_ws
bash scripts/bootstrap.sh
```

脚本会：

```text
检查 Ubuntu / ROS 2 Humble
从 /opt/ros/humble 加载环境
运行 rosdep install
构建四个包
提示启动命令
```

如果当前账号没有 sudo，可以先手动安装依赖，再：

```bash
SKIP_ROSDEP=1 bash scripts/bootstrap.sh
```

### 方式 B：手动

```bash
cd ~/spark_sim_ws
source /opt/ros/humble/setup.bash
rosdep install --from-paths src --ignore-src -r -y
colcon build --symlink-install
source install/setup.bash
```

`realsense2_description` 使用 Spark 的 D435 xacro。当前雷达已改为简单圆柱几何体，不再需要 `ydlidar_ros2_driver`。

## 5. 启动

### 普通仿真

```bash
source /home/<user>/spark_sim_ws/install/setup.bash
ros2 launch spark_gazebo spark_gazebo.launch.py
```

默认：

```text
教室 world
Gazebo GUI
RViz
teleop 终端
```

轻量模式：

```bash
ros2 launch spark_gazebo spark_gazebo.launch.py \
  gui:=false rviz:=false teleop:=false
```

### 仿真 + SLAM

```bash
ros2 launch spark_gazebo slam_2d_with_sim.launch.py
```

关闭 GUI：

```bash
ros2 launch spark_gazebo slam_2d_with_sim.launch.py \
  gui:=false slam_rviz:=false teleop:=false
```

### Nav2

先启动仿真，再另开终端：

```bash
ros2 launch spark_gazebo nav2_classroom.launch.py rviz:=true
ros2 run spark_gazebo nav2_classroom_goal.py
```

## 6. 最小验收

```bash
source install/setup.bash

ros2 launch spark_gazebo spark_gazebo.launch.py --show-args
ros2 launch spark_gazebo slam_2d_with_sim.launch.py --show-args

ros2 launch spark_gazebo spark_gazebo.launch.py \
  gui:=false rviz:=false teleop:=false
```

另开终端：

```bash
ros2 topic list | grep -E 'scan|odom|imu|clock'
ros2 topic hz /scan
ros2 topic hz /odom
ros2 node list | grep -E 'gazebo|robot_state'
```

SLAM：

```bash
ros2 launch spark_gazebo slam_2d_with_sim.launch.py \
  gui:=false slam_rviz:=false teleop:=false
ros2 topic echo /map --once
```

## 7. 抽取边界

这个工作区只保证仿真运行。  
如果部署到一台没有 Spark 硬件的新设备，推荐只复制这三个包；不要复制整个 `spark_humble`。

如果以后进一步精简：

```text
不用 D435 → 去掉 realsense2_description 相关 xacro
不用自定义 smoother → 改用 SimpleSmoother，可去掉 spark_nav_planner
当前雷达已用简单几何体，无需 ydlidar_ros2_driver
不用 RTAB/Cartographer → 去掉对应依赖和 launch
```

## 8. 当前未包含的验证

当前工作区建立后还需要在目标机执行：

```text
[ ] rosdep 安装成功
[ ] colcon build 成功
[ ] 普通仿真启动
[ ] /scan /odom 有数据
[ ] Nav2 四点导航
[ ] slam_2d_with_sim 启动
[ ] /map 有数据
```

本地当前开发机缺 `gazebo_ros`，需要先补依赖或在 Spark 上验证。

## 9. 验证记录

见 `VALIDATION.md`。当前已确认 4 个包可以编译；Spark 上启动时遇到 Gazebo `gzserver` 退出码 -11，原工作区也可复现，需要单独排查渲染环境。
