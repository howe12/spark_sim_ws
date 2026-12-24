# Spark 最小仿真工作区

更新时间：2026-12-23
定位：只运行 Gazebo 仿真，不包含 Spark 硬件驱动、机械臂、真实相机/雷达驱动。

WSL2（Windows + WSLg）部署见 [WSL_DEPLOYMENT.md](WSL_DEPLOYMENT.md)。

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

在 Windows 上使用 WSL 时，要求 WSL2 + Ubuntu 22.04 + WSLg，并建议给默认 teleop 终端安装 `gnome-terminal`、启动用户态 D-Bus；完整要求、步骤与排障见 [WSL_DEPLOYMENT.md](WSL_DEPLOYMENT.md)。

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

### 4.3 WSL2 快速流程

适用：WSL2 + Ubuntu 22.04 + WSLg + 已安装 ROS 2 Humble。详细说明、私有仓库导入、teleop 的 D-Bus 配置、镜像加速及排障见 [WSL_DEPLOYMENT.md](WSL_DEPLOYMENT.md)。

在 WSL 终端中：

```bash
cd ~/spark_sim_ws

# 安装 Gazebo Classic 11、Nav2、SLAM 等依赖
bash scripts/install_deps.sh

# 仅首次需要；普通用户执行 rosdep init 时加 sudo
rosdep init
rosdep update

# 补齐 xacro / rtabmap_ros 等 package.xml 依赖并构建 4 个包
bash scripts/bootstrap.sh
```

构建成功后打开新的 WSL 终端，或重新加载环境：

```bash
source /opt/ros/humble/setup.bash
source ~/spark_sim_ws/install/setup.bash
```

WSL 中优先使用无界面模式做检查（仍需要可用的 WSLg/OpenGL 渲染环境）：

```bash
# 无界面轻量仿真
ros2 launch spark_gazebo spark_gazebo.launch.py \
  gui:=false rviz:=false teleop:=false

# 无界面仿真 + SLAM
ros2 launch spark_gazebo slam_2d_with_sim.launch.py \
  gui:=false slam_rviz:=false teleop:=false
```

完整 GUI 仿真需要 WSLg；默认 `teleop:=true` 还依赖 `gnome-terminal` 与用户态 D-Bus，尚未配置时请使用 `teleop:=false`。

## 5. 启动

### 普通仿真

```bash
source ~/spark_sim_ws/install/setup.bash
ros2 launch spark_gazebo spark_gazebo.launch.py
```

默认：

```text
教室 world
Gazebo GUI
RViz
teleop 终端
```

WSL 中默认 teleop 终端依赖 `gnome-terminal` 与用户态 D-Bus；若不需要或尚未配置，使用下面的轻量模式，或把 `teleop:=false` 加到启动命令。

轻量模式：

```bash
ros2 launch spark_gazebo spark_gazebo.launch.py \
  gui:=false rviz:=false teleop:=false
```

### 键盘控制与自动停车

launch 默认启动 `cmd_vel_watchdog`，参数 `cmd_vel_timeout` 默认 `0.8` 秒：

```text
按住方向键（终端自动重复）→ 持续有 /cmd_vel → 机器人正常移动
松开按键 → 0.8 秒内没有新的 /cmd_vel → watchdog 发布零速度 → 机器人停下
```

原因：Gazebo 的 `diff_drive` 插件会一直执行最后一条 `/cmd_vel`，而终端键盘没有“抬键”事件；`0.8 s` 大于 X11 默认按键重复延迟（500 ms），避免按住时误触发停车。

调整或关闭：

```bash
# 更快停车（注意可能和按键重复延迟冲突）
ros2 launch spark_gazebo spark_gazebo.launch.py cmd_vel_timeout:=0.6

# 关闭超时停车（恢复旧行为，不推荐）
ros2 launch spark_gazebo spark_gazebo.launch.py cmd_vel_timeout:=0.0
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

### 分别启动仿真和 SLAM

已有一个仿真在运行时，单独启动 SLAM：

```bash
ros2 launch spark_gazebo slam_2d.launch.py
```

`slam_2d.launch.py` 只启动 `slam_toolbox`，**不会启动 Gazebo**；它默认同时打开一个 SLAM 专用的 RViz 视图：

```text
Fixed Frame: map
LaserScan:   /scan
Map:         /map   (Transient Local)
RobotModel:  /robot_description
TF:          /tf
```

如果已经用 `spark_gazebo.launch.py` 打开过 RViz（`urdf.rviz`，只有 RobotModel/TF，没有 LaserScan/Map），可以：

```text
方案 A：保留两个 RViz 窗口（新的 slam_rviz2 显示地图/scan）
方案 B：再开一个终端只起 SLAM，不重复开 RViz
```

```bash
ros2 launch spark_gazebo slam_2d.launch.py rviz:=false
```

也可以一开始就用无 RViz 的仿真，再让 SLAM 打开自己的视图：

```bash
ros2 launch spark_gazebo spark_gazebo.launch.py rviz:=false
ros2 launch spark_gazebo slam_2d.launch.py
```

手工在现有 RViz 中添加显示时，需要设置：

```text
Global Options → Fixed Frame: map
Add → LaserScan → Topic: /scan
Add → Map       → Topic: /map
```

注意：`urdf.rviz` 默认 Fixed Frame 是 `base_link`，看不到地图；`/map` 要等 `slam_toolbox` 启动并收到有效扫描后才出现。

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

## 8. 验证状态与未覆盖项

WSL2（Ubuntu 22.04 + WSLg）已完成依赖安装、4 包构建、Gazebo/RViz 启动、`/scan`、`/odom`、仿真 + SLAM、`/map` 和 teleop 终端的运行验证；要求、步骤和排障沉淀在 [WSL_DEPLOYMENT.md](WSL_DEPLOYMENT.md)，本次记录见 [VALIDATION.md](VALIDATION.md)。

本轮尚未做端到端运行验证：

```text
[ ] Nav2 四点导航
[ ] camera:=true 的 D435 深度相机仿真
[ ] Cartographer / RTAB-Map 实际建图
```

Spark 设备上的 Gazebo 崩溃是独立的历史问题，尚未在 Spark 上复测。

## 9. 验证记录

见 [VALIDATION.md](VALIDATION.md)。已确认 4 个包可以编译；WSL2 上已打通无界面仿真、GUI 仿真和 SLAM `/map` 验证。Spark 上启动时曾遇到 Gazebo `gzserver` 退出码 -11，原工作区也可复现，仍需在 Spark 上单独排查渲染环境。

## 10. 功能测试矩阵

逐项测试表见：

- [TEST_MATRIX.md](TEST_MATRIX.md)：功能列表、测试命令、预期输出、通过标准、当前状态
- [test_matrix.csv](test_matrix.csv)：机器可读版本，便于记录和统计

当前状态（以 TEST_MATRIX.md 为准，共 20 项）：

```text
已通过（WSL2 + 本机）：8 项
  A-01 依赖安装、A-02 编译、B-01 基础仿真（GUI）、B-02 无界面启动、
  B-03 一键仿真 + SLAM、C-01 传感器话题、D-01 slam_toolbox 2D、
  C-05 cmd_vel 超时自动停车
部分通过：1 项
  C-04 teleop 终端/键盘节点已启动，实际按键未自动化测试
未测：11 项
  C-02 TF、C-03 D435 相机、D-02 Cartographer、D-03 RTAB-Map、
  D-04 Nav2 四点导航、D-05 自动绕圈、E-01/E-02 地图保存、
  E-03 多场景、E-04 课程版本切换、F-01 性能
Spark 设备：
  gzserver exit code -11，尚待单独排查
```

## 11. 常见问题

### Gazebo 打开了，但看不到机器人

检查启动日志里是否有：

```text
[ERROR] [spawn_entity.py-5]: process has died [pid ..., exit code 1]
```

或手动执行时看到：

```text
ImportError: .../libstdc++.so.6: version `GLIBCXX_3.4.30' not found (required by rclpy)
```

原因：终端激活了 conda（提示符带 `(base)` 等），`spawn_entity.py` 的 `#!/usr/bin/env python3` 会用到 conda Python，而不是系统 Python，真正生成机器人的 `spawn_entity` 直接退出。

解决办法：

```bash
conda deactivate
ros2 launch spark_gazebo spark_gazebo.launch.py
```

或临时让系统 Python 优先：

```bash
PATH=/usr/bin:/bin:$PATH ros2 launch spark_gazebo spark_gazebo.launch.py
```

仓库已把 `spark_gazebo.launch.py` 中的 `spawn_entity.py` 固定用 `/usr/bin/python3` 调用，两个 Python 测试脚本的 shebang 也改为 `/usr/bin/python3`；更新仓库并重新 `colcon build` 后，即使 conda 激活也能正常生成机器人。

确认机器人已生成：

```bash
ros2 node list | grep -E 'gazebo|robot_state'
ros2 topic echo /odom --once
```

### SLAM 的 RViz 里没有 scan/map

先确认话题实际存在：

```bash
ros2 topic list | grep -E '^/(scan|map|odom)$'
ros2 topic hz /scan
ros2 topic echo /map --once
ros2 node list | grep slam
```

如果 `/scan` 存在但 `/map` 还没出现，检查 SLAM 日志里有没有：

```text
Registering sensor: [Custom Described Lidar]
Message Filter dropping message
```

- `spark_gazebo.launch.py` 默认打开的 RViz 使用 `urdf.rviz`，Fixed Frame 是 `base_link`，只有 RobotModel/TF，**没有** LaserScan 和 Map 显示；
- `slam_2d.launch.py` 现在默认用 `slam.rviz` 打开独立 RViz（`slam_rviz2`），Fixed Frame 为 `map`，已带 `/scan` 和 `/map` 显示；
- `/map` 只有在 `slam_toolbox` 收到 TF 可用的扫描后才会发布；启动初期看到一次 `Message Filter dropping message` 通常会在获得 TF 后自行恢复；
- 如果 `/scan` 或 TF 在另一个终端里查不到，先确认所有终端都使用同一个 `ROS_DOMAIN_ID`（当前本机 `.bashrc` 中是 `5`）和同一个 `ROS_DOMAIN_ID`/RMW 设置。
