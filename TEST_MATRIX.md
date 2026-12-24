# spark_sim_ws 功能测试矩阵

更新时间：2026-12-24  
工作区：`spark_sim_ws`  
状态口径：

```text
已通过   已实际执行并满足全部通过标准
部分通过 已执行一部分，但未完成完整验收
未测     尚未执行，或当前环境无法执行
阻塞     受已有问题影响，执行会失败（当前为 gzserver -11）
未执行   脚本/流程存在，但还没有实际运行
```

## 1. 当前结论

```text
已通过（WSL2 + 本机）：9 项
  A-01 依赖安装、A-02 编译、B-01 基础仿真、B-02 无界面启动、
  B-03 仿真 + SLAM、C-01 传感器话题、D-01 slam_toolbox 2D、
  C-05 cmd_vel 超时自动停车、E-01 保存 2D 地图
部分通过：1 项
  C-04 teleop 终端与键盘节点；实际按键事件未自动化测试
未测：10 项
  C-02 TF、C-03 D435 相机、D-02 Cartographer、D-03 RTAB-Map、
  D-04 Nav2 四点导航、D-05 自动绕圈、E-02 RTAB-Map 数据库保存、
  E-03 多场景、E-04 课程版本切换、F-01 性能
Spark 设备：gzserver 退出码 -11，尚待排查
```

> 已通过项来自 WSL2（Windows 本机 WSLg）实测，详见 `WSL_DEPLOYMENT.md` 和 `VALIDATION.md`。  
> 本机 `/develop/Feishu-DSH` 还缺 `gazebo`、`gazebo_ros`、`gazebo_plugins`、`rtabmap_ros`（RTAB 才需要）。  
> Spark `/home/spark/spark_sim_ws` 已编译成功，但 `gzserver` 启动后退出码 `-11`，原 `spark_humble` 工作区同样复现。

## 2. 功能总表

| 编号 | 功能 | 关键入口 | 通过标准 | 当前状态 |
|---|---|---|---|---|
| A-01 | 安装 Gazebo/ROS 依赖 | `bash scripts/install_deps.sh` | 脚本退出 0；`gzserver`、`gazebo_ros` 可用 | 已通过（WSL2） |
| A-02 | 构建工作区 | `bash scripts/bootstrap.sh` | `colcon build` 4 包成功 | 已通过（WSL2/本地/Spark） |
| B-01 | 基础仿真启动 | `ros2 launch spark_gazebo spark_gazebo.launch.py` | Gazebo 启动，`spark` 生成，界面/话题正常 | 已通过（WSL2 GUI）；Spark 阻塞 |
| B-02 | 无界面轻量启动 | `gui:=false rviz:=false teleop:=false` | `gzserver` 存活，`/scan` `/odom` 有数据 | 已通过（WSL2） |
| B-03 | 一键仿真 + SLAM | `slam_2d_with_sim.launch.py` | `/map` 有数据，RViz 显示地图 | 已通过（WSL2） |
| C-01 | 传感器话题 | `ros2 topic hz` | `/scan` `/odom` `/imu_data` `/clock` 持续发布 | 已通过（WSL2） |
| C-02 | TF 链 | `tf2_echo` | `base_footprint→laser_frame→camera` 可查 | 未测 |
| C-03 | D435 相机 | `camera:=true` | 彩色/深度话题有数据 | 未测 |
| C-04 | 键盘遥控 | `teleop_twist_keyboard` | `/cmd_vel` 有输出，`/odom` 变化 | 部分通过（终端/节点已启动；实际按键未自动化验证） |
| C-05 | cmd_vel 超时停车 | `cmd_vel_watchdog`，`cmd_vel_timeout` | 停止发指令后 0.8s 内发零速度并停车 | 已通过（本机单次/连续指令实测） |
| D-01 | slam_toolbox 2D | `slam_2d.launch.py` / `slam_2d_with_sim.launch.py` | 建图成功，`/map` 可保存 | 已通过（WSL2 `/map` 138×124） |
| D-02 | Cartographer 2D | `cartographer_2d.launch.py` | 建图成功，可保存 | 未测 |
| D-03 | RTAB-Map 3D | `slam_rtabmap.launch.py` | 依赖 `camera:=true`，数据库生成 | 未测 |
| D-04 | Nav2 四点导航 | `nav2_classroom.launch.py` + `nav2_classroom_goal.py` | 四段均 `SUCCEEDED` | 未测 |
| D-05 | 自动绕圈 | `drive_classroom_loop.py` | 完成 5 段路径并停止 | 未测 |
| E-01 | 保存 2D 地图 | `save_2d_map.sh` | 生成 `.pgm` + `.yaml` | 已通过（本机保存到工作区 maps/） |
| E-02 | 保存 RTAB-Map 数据库 | `save_rtabmap.sh` | 生成 `.db` | 未测 |
| E-03 | 多场景切换 | `world:=...` | 指定 world 正常加载 | 未测 |
| E-04 | 课程版本切换 | `course/apply_version.sh student|teacher` | 配置切换成功，重启后生效 | 未测 |
| F-01 | 性能观察 | `gz stats -p`、`ps`、`free` | 记录实时因子、CPU、内存 | 未测 |

## 3. 功能清单与测试步骤

### A. 环境与构建

#### A-01 安装依赖

```bash
cd ~/spark_sim_ws
bash scripts/install_deps.sh
```

需要 RTAB-Map 时：

```bash
bash scripts/install_deps.sh --with-rtabmap
```

只查看将安装哪些包：

```bash
bash scripts/install_deps.sh --dry-run
```

预期：安装 `gazebo`、`ros-humble-gazebo-ros-pkgs`、`ros-humble-gazebo-plugins`、`teleop`、`nav2`、`slam_toolbox`、`cartographer` 等，并校验 `gzserver`、`gazebo_ros`、`gazebo_plugins`。

通过标准：

```text
命令退出码 0
gazebo_ros、gazebo_plugins、gzserver 都可用
```

#### A-02 构建

```bash
cd ~/spark_sim_ws
source /opt/ros/humble/setup.bash
colcon build --symlink-install
```

预期：

```text
Summary: 4 packages finished
```

通过标准：4 个包（`spark_gazebo`、`spark_description`、`spark_nav_planner`、`realsense2_description`）都完成构建。

> `scripts/bootstrap.sh` 会额外检查 `gazebo_ros`；在没装 Gazebo 依赖的机器上会失败。

### B. 仿真启动

#### B-01 基础仿真

```bash
ros2 launch spark_gazebo spark_gazebo.launch.py
```

默认：Gazebo GUI + RViz + teleop 终端，world 为 `spark_classroom.world`，机器人起点 `(0, -4.2)`，朝向 +Y。

轻量启动：

```bash
ros2 launch spark_gazebo spark_gazebo.launch.py \
  gui:=false rviz:=false teleop:=false
```

可调参数：

```text
world   world 文件路径
gui     true/false
rviz    true/false
teleop  true/false
camera  true/false
verbose true/false
x y z yaw  初始位姿
```

通过标准：`gzserver` 存活，`spark` 实体生成，无 `process has died`。

#### B-02 一键仿真 + SLAM

```bash
ros2 launch spark_gazebo slam_2d_with_sim.launch.py
```

轻量：

```bash
ros2 launch spark_gazebo slam_2d_with_sim.launch.py \
  gui:=false slam_rviz:=false teleop:=false
```

注意：合并 launch 控制 RViz 的参数是 `slam_rviz`，不是 `rviz`。

通过标准：`/map` 有数据，RViz 显示地图。

### C. 传感器与控制

#### C-01 传感器话题

```bash
ros2 topic list | grep -E 'scan|odom|imu|clock|joint_states'
ros2 topic hz /scan
ros2 topic hz /odom
ros2 topic hz /imu_data
```

预期：

```text
/scan        约 10 Hz
/odom        约 50 Hz
/imu_data    约 100 Hz
/clock       仿真时间
/joint_states 持续发布
```

#### C-02 TF

```bash
ros2 run tf2_ros tf2_echo base_footprint laser_frame
ros2 run tf2_ros tf2_echo base_link camera_bottom_screw_frame
ros2 run tf2_tools view_frames
```

通过标准：`base_footprint → base_link → laser_frame`、`base_link → camera_bottom_screw_frame` 都存在。

#### C-03 D435 相机

```bash
ros2 launch spark_gazebo spark_gazebo.launch.py \
  gui:=false camera:=true rviz:=false teleop:=false

ros2 topic hz /camera/color/image_raw
ros2 topic hz /camera/aligned_depth_to_color/image_raw
```

预期话题：

```text
/camera/color/image_raw
/camera/aligned_depth_to_color/image_raw
/camera/depth/color/points
```

#### C-04 键盘遥控

```bash
ros2 run teleop_twist_keyboard teleop_twist_keyboard
```

或直接发速度：

```bash
ros2 topic pub --rate 10 /cmd_vel geometry_msgs/msg/Twist \
  "{linear: {x: 0.08}, angular: {z: 0.0}}"
```

停止：

```bash
ros2 topic pub --once /cmd_vel geometry_msgs/msg/Twist \
  "{linear: {x: 0.0}, angular: {z: 0.0}}"
```

通过标准：`/odom` 位置/朝向随指令变化，机器人无异常抖动。

#### C-05 cmd_vel 超时自动停车

`spark_gazebo.launch.py` 默认启动 `cmd_vel_watchdog`，默认 0.8 秒超时。

验证：

```bash
ros2 launch spark_gazebo spark_gazebo.launch.py gui:=false rviz:=false teleop:=false
ros2 topic pub --once /cmd_vel geometry_msgs/msg/Twist "{linear: {x: 0.2}}"
ros2 topic echo /odom --once --field pose.pose.position
sleep 1.5
ros2 topic echo /odom --once --field pose.pose.position
```

通过标准：一次非零指令后机器人在 0.8 秒内自动停车（后续 `/odom` 位置基本不再变化），日志出现 `no /cmd_vel for 0.80s, publishing zero velocity`。

调整：

```bash
ros2 launch spark_gazebo spark_gazebo.launch.py cmd_vel_timeout:=0.6
ros2 launch spark_gazebo spark_gazebo.launch.py cmd_vel_timeout:=0.0   # 关闭
```

### D. SLAM 与导航

#### D-01 slam_toolbox 2D

单独启动（需先启动仿真）：

```bash
ros2 launch spark_gazebo slam_2d.launch.py
ros2 run spark_gazebo drive_classroom_loop.py
```

`slam_2d.launch.py` 默认用 `rviz/slam.rviz` 打开独立 RViz（`slam_rviz2`），Fixed Frame 为 `map`，内置 `/scan` 与 `/map` 显示；不需要 RViz 时加 `rviz:=false`。

通过标准：`/map` 有数据，可保存。

#### D-02 Cartographer 2D

```bash
ros2 launch spark_gazebo cartographer_2d.launch.py
ros2 run spark_gazebo drive_classroom_loop.py
```

通过标准：建图完成，地图可保存。

#### D-03 RTAB-Map 3D

必须先开相机：

```bash
ros2 launch spark_gazebo spark_gazebo.launch.py \
  gui:=false camera:=true rviz:=false teleop:=false

ros2 launch spark_gazebo slam_rtabmap.launch.py
ros2 run spark_gazebo drive_classroom_loop.py
```

通过标准：RTAB-Map 运行，生成数据库，无报错退出。

#### D-04 Nav2 四点导航

先启动仿真，再：

```bash
ros2 launch spark_gazebo nav2_classroom.launch.py rviz:=true
```

另开终端：

```bash
ros2 run spark_gazebo nav2_classroom_goal.py
```

四个目标：

```text
(2.9, 3.0)
(0.0, 3.0)
(2.9, -4.2)
(0.0, -4.2)
```

检查：

```bash
ros2 lifecycle get /map_server
ros2 lifecycle get /amcl
ros2 lifecycle get /planner_server
ros2 lifecycle get /controller_server
ros2 lifecycle get /bt_navigator
```

通过标准：所有 lifecycle 为 `active [3]`；四段结果均 `TaskResult.SUCCEEDED`；无 `Collision Ahead`、`No valid trajectories`、`Failed to make progress`。

#### D-05 自动绕圈

```bash
ros2 run spark_gazebo drive_classroom_loop.py
```

通过标准：5 段路径走完，输出 `classroom loop done`，最后自动停止发速度。

### E. 地图与扩展

#### E-01 保存 2D 地图

```bash
ros2 run spark_gazebo save_2d_map.sh
```

必须在 SLAM 还没停止（未按 Ctrl-C）时执行。默认保存到当前工作区下的 `maps/`：

```bash
ros2 run spark_gazebo save_2d_map.sh
# 生成 maps/classroom_slam.pgm + maps/classroom_slam.yaml
```

指定目录和名称：

```bash
ros2 run spark_gazebo save_2d_map.sh /path/to/maps my_map
```

通过标准：生成 `.pgm` 和 `.yaml`，且文件可被 map_server / Nav2 加载。

#### E-02 保存 RTAB-Map 数据库

```bash
ros2 run spark_gazebo save_rtabmap.sh
```

通过标准：默认路径下 `.db` 存在并复制成功。

#### E-03 多场景

```bash
ros2 launch spark_gazebo spark_gazebo.launch.py \
  gui:=false rviz:=false teleop:=false \
  world:=$(ros2 pkg prefix spark_gazebo)/share/spark_gazebo/worlds/spark_empty.world
```

可选 world：

```text
spark_classroom.world
spark_classroom_nocam.world
spark_classroom_fix1.world
spark_classroom_roomonly.world
spark_classroom_roomonly_nocam.world
spark_empty.world
spark_room.world
spark_room_lights.world
spark_room_min.world
spark_room_pointlights.world
spark_demo.world
spark_house.world
```

`spark_house.world` 依赖 `turtlebot3_house` 模型。

#### E-04 课程版本切换

```bash
cd src/spark_gazebo
bash course/apply_version.sh student
# 或
bash course/apply_version.sh teacher
```

切换后需重启 Gazebo/Nav2。

## 4. 测试记录表

| 编号 | 测试日期 | 测试人 | 结果 | 证据路径/日志 | 失败原因 | 备注 |
|---|---|---|---|---|---|---|
|  |  |  |  |  |  |  |

## 5. 推荐测试顺序

```text
A-01 依赖安装
A-02 构建
B-01 基础仿真
C-01 传感器话题
C-02 TF
C-04 遥控
D-04 Nav2 四点
D-05 自动绕圈
B-03 仿真 + SLAM
D-01 slam_toolbox
D-02 Cartographer
D-03 RTAB-Map
E-01/E-02 保存地图
E-03 多场景
E-04 课程版本切换
F-01 性能
```

## 6. 当前阻塞

```text
Spark：gzserver 启动后 exit code -11
本机：缺 gazebo / gazebo_ros / gazebo_plugins
WSL2：已跑通（见 WSL_DEPLOYMENT.md / VALIDATION.md）
```

`VALIDATION.md` 已记录。  
当前可在 WSL2 上继续逐项跑剩余测试；Spark 与本地开发机需要先解决 `gzserver -11` 或补齐 Gazebo 依赖。

## 7. WSL2 已验证结果（2026-12-23）

```text
A-01 依赖安装：install_deps.sh 退出码 0
A-02 构建：rosdep + bootstrap.sh + colcon build 4 包成功
B-01 GUI 启动：gzserver / gzclient / rviz2 持续运行
B-02 无界面启动：/scan ≈11.9 Hz，/odom ≈49.9 Hz
B-03 仿真 + SLAM：/map 收到，138×124，0.05 m
C-01 传感器：/clock、/imu_data 等插件话题出现
C-04 teleop：终端与 teleop_twist_keyboard 启动（运动响应未单独验证）
D-01 slam_toolbox：/slam_toolbox 节点注册雷达并发布 /map
```

本轮未做端到端验证：

```text
C-02 TF
C-03 D435 相机
D-02 Cartographer
D-03 RTAB-Map
D-04 Nav2 四点导航
D-05 自动绕圈
E-01/E-02 地图保存
E-03 多场景
E-04 课程版本切换
F-01 性能
```
