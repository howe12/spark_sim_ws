# spark_sim_ws 验证记录

更新时间：2026-12-23

## 已验证

### WSL2 实机部署（2026-12-23）

部署要求与完整过程见 [WSL_DEPLOYMENT.md](WSL_DEPLOYMENT.md)。

```text
环境：Windows 本机 WSL2
发行版：Ubuntu 22.04.5 LTS
用户：root（工作区 /root/spark_sim_ws，即 ~/spark_sim_ws）
ROS：Humble
Gazebo：Classic 11.10.2
显示：WSLg（DISPLAY=:0，WAYLAND_DISPLAY=wayland-0）
OpenGL：Mesa 23.2.1 + WSLg D3D12 硬件加速
仓库起始提交：2cbcb056cedfe94d760af660d1adeba51a1bbaa0
```

#### 依赖安装与构建

```text
[x] scripts/install_deps.sh 退出码 0
    gazebo_ros / gazebo_plugins / nav2_bringup / slam_toolbox /
    teleop_twist_keyboard / gzserver 校验通过
[x] rosdep init、rosdep update 成功
[x] scripts/bootstrap.sh 退出码 0
    rosdep 补齐 xacro、rtabmap_ros 等依赖
[x] colcon build --symlink-install：4 packages finished
    spark_gazebo
    spark_description
    spark_nav_planner
    realsense2_description
```

本次为适配 WSL 对仓库做的修改：

```text
scripts/install_deps.sh
  移除 set -u，避免 source /opt/ros/humble/setup.bash 时因未定义变量退出
scripts/bootstrap.sh
  source /opt/ros/humble/setup.bash 前后临时 set +u / set -u
src/spark_gazebo/launch/spark_gazebo.launch.py
  GAZEBO_MODEL_PATH 加入 /usr/share/gazebo-11/models、
  spark_description 与 realsense2_description 的 share 父目录
  spawn_entity.py 增加 -package_to_model，解析 URDF 的 package:// 网格 URI
```

#### 仿真实测

无界面启动命令：

```bash
ros2 launch spark_gazebo spark_gazebo.launch.py \
  gui:=false rviz:=false teleop:=false
```

```text
[x] 启动成功；该模式用于跳过 gzclient / RViz / teleop 终端
[x] 教室 world、sun、Desk、VisitorChair 从本地模型路径加载，不再等待在线模型库
[x] /clock 正常发布并推进
[x] /scan 约 11.9 Hz，有实际 LaserScan 数据（range_max=12.0）
[x] /odom 约 49.9 Hz，有位姿数据
[x] /imu_data 等插件 topic 出现
[x] 节点包含 /gazebo、/robot_state_publisher、/diff_drive、/laserscan、/joint_state_publisher
[x] 清理检查无残留 gzserver / ros2 / spawn_entity 进程
```

GUI 启动检查（`gui:=true rviz:=true teleop:=false`）：

```text
[x] WSLg 下 gzserver、gzclient、rviz2 均启动并持续运行
[x] 仿真运行期间 /scan 约 11.9 Hz，/odom 约 49.9 Hz
[x] 未出现 Gazebo/Ogre 初始化崩溃
```

仿真 + SLAM（无界面）：

```bash
ros2 launch spark_gazebo slam_2d_with_sim.launch.py \
  gui:=false slam_rviz:=false teleop:=false
```

```text
[x] /slam_toolbox 节点启动，日志出现 Registering sensor: [Custom Described Lidar]
[x] /map 为 nav_msgs/msg/OccupancyGrid，由 /slam_toolbox 以 RELIABLE + TRANSIENT_LOCAL 发布
[x] 实际收到地图：frame=map，138×124，分辨率 0.05 m
[x] 栅格统计：occupied=198，free=3529，unknown=13385
```

teleop 终端：

```text
[x] 安装 gnome-terminal，并在当前 WSL 会话启动用户态 D-Bus 后，
    gnome-terminal-server 与 teleop_twist_keyboard 均正常启动并保持运行
[!] 用户态 D-Bus 为手工启动，WSL 重启后需重新启动；不影响 teleop:=false 的无界面验证
```

启动日志说明：

```text
[!] robot_state_publisher 提示 base_footprint 带 inertia 的 KDL 警告，不影响启动
[!] 个别无界面运行出现过 failed to send response to /spawn_entity (timeout) 警告，
    但实体已生成，/odom、/scan 正常；具体日志见 WSL_DEPLOYMENT.md 第 7 节
```

### 本地开发机（历史记录）

```text
workspace: /develop/Feishu-DSH/spark_sim_ws
ROS: Humble
colcon build: 4 packages finished
包含:
  spark_gazebo
  spark_description
  spark_nav_planner
  realsense2_description
```

### Spark 抽取工作区（历史记录）

```text
workspace: /home/spark/spark_sim_ws
colcon build: 4 packages finished
```

抽取时移除了 `ydlidar_ros2_driver`，仿真雷达改为简单圆柱几何体。

## Spark 设备历史阻塞（尚未在 Spark 上复测）

在 Spark 上启动仿真时曾出现：

```text
gzserver process has died [exit code -11]
```

复现范围：

```text
抽取工作区已复现
原 spark_humble 工作区也复现
```

因此当时不是抽取工作区独有的依赖问题；主工作区同样出现 Gazebo 崩溃。

部分诊断：

```text
gzserver 不带 ROS 插件、且不打开 DISPLAY 时可以运行
带 DISPLAY 时在 Ogre/OpenGL 初始化阶段崩溃
```

可能方向：

```text
X11/OpenGL 渲染环境
Gazebo/Ogre 与当前显示会话
相机传感器渲染
```

WSL2 + WSLg 上的验证通过不代表 Spark 设备上的图形环境问题已解决，仍需在 Spark 上单独排查。
（此前抽取工作区曾因启动脚本 `set -u` 与 ROS setup 冲突、缺少系统模型路径和 `package://` 网格未转换为 `model://` 而无法完成启动；这些问题已在当前仓库修复并在 WSL2 上验证。）

## 尚未完成

WSL2：

```text
[ ] Nav2 四点导航端到端验证
[ ] camera:=true 的 D435 深度相机仿真
[ ] Cartographer / RTAB-Map 实际建图运行
```

Spark 设备：

```text
[ ] gzserver 退出码 -11 的原因定位与修复
[ ] Spark 上带 DISPLAY 的完整启动复测
[ ] Spark 上 /scan、/odom、/map 运行复测
```
