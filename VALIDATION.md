# spark_sim_ws 验证记录

更新时间：2026-12-22

## 已验证

### 本地开发机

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

### Spark 抽取工作区

```text
workspace: /home/spark/spark_sim_ws
colcon build: 4 packages finished
```

抽取时移除了 `ydlidar_ros2_driver`，仿真雷达改为简单圆柱几何体。

## 当前阻塞

在 Spark 上启动仿真时：

```text
gzserver process has died [exit code -11]
```

复现范围：

```text
抽取工作区已复现
原 spark_humble 工作区也复现
```

因此当前不是抽取工作区独有的依赖问题；主工作区同样出现 Gazebo 崩溃。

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

需要单独排查，不影响当前最小工作区的目录结构和编译验证。

## 尚未完成

```text
[ ] gzserver 崩溃原因定位
[ ] 抽取工作区完整启动验证
[ ] /scan /odom /map 运行验证
```
