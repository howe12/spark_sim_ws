const root="https://github.com/howe12/spark_sim_ws", ref=root+"/blob/9b3e4ba9c35e23df28d3505b6599fc2fa58caa96/", pkg="src/spark_gazebo/";
const setup="cd \"$HOME/spark_sim_ws\"\nsource /opt/ros/humble/setup.bash\nsource install/setup.bash\nexport ROS_DOMAIN_ID=77 GAZEBO_MASTER_URI=http://127.0.0.1:11377";
const sim="ros2 launch spark_gazebo spark_gazebo.launch.py teleop:=false", slam="ros2 launch spark_gazebo slam_2d_with_sim.launch.py teleop:=false", nav="ros2 launch spark_gazebo nav2_classroom.launch.py rviz:=true";
const modules=["初识仿真","让车动起来","模型与运动","感知与坐标","自己建图","自主导航","对照实验","三维与任务"];
const lessons=[];
function L(title,question,idea,steps,check,answer,path){lessons.push({title,question,idea,steps,check,answer,path})}
L("认识 Spark 和教室","轮子动了，怎么知道机器人真的前进了？","把机器人想成一位在教室送书的同学。它需要看清桌腿、估计位置、选一条路，再驱动车轮。Gazebo 计算虚拟世界里的运动和碰撞。RViz 把机器人收到的数据画出来。你可以同时观察世界和机器人眼中的世界。",[
["先看地图","打开本页地图，选择第一个目标。深色点是占用栅格，浅色区域是可通行候选区，灰色区域仍然未知。找一段不能直穿的桌椅区域。"],
["追踪一次运动","控制程序把速度发到 /cmd_vel，差速驱动让车轮运动。/odom 报告估计的位姿和速度，/scan 报告周围障碍的距离。先把这三个话题按指令与反馈分类。"],
["画出你的路线","从教室后方的起点到右前方，标出两个可能擦碰的位置。保存一张带标记的截图，第 18 课再与真实规划结果比较。"]
],"如果只看到 /cmd_vel 有消息，能证明车已经动了吗？","不能。还要查看 /odom 的位置变化和 Gazebo 中机器人相对桌椅的位置。车轮打滑时，两种观察甚至可能不一致。","README.md")
L("选择你的运行环境","Windows 上的命令该在哪个窗口输入？","Windows 用户在 PowerShell 中安装并进入 WSL2，此后的命令都在 Ubuntu 终端里执行。原生 Ubuntu 用户直接从系统检查开始。课程使用 Ubuntu 22.04、ROS 2 Humble 和 Gazebo Classic 11。",[
["Windows · PowerShell","先列出发行版。如果已有 Ubuntu-22.04 且 VERSION 为 2，跳到进入系统。首次安装请以管理员身份运行安装命令，按提示重启并创建 Linux 用户。","wsl --list --verbose","windows"],
["Windows · 首次安装","只在尚未安装 Ubuntu 22.04 时执行。","wsl --install -d Ubuntu-22.04","windows"],
["Windows · 进入系统","进入后，提示符通常以 $ 结尾。WSLg 负责显示 Linux 图形窗口。","wsl -d Ubuntu-22.04","windows"],
["Ubuntu · 检查系统","pwd 显示当前位置，cd 回到个人目录。检查发行版和显示环境。若版本不同，请先准备对应的 22.04 环境。","cd ~\npwd\ngrep PRETTY_NAME /etc/os-release\necho \"$DISPLAY $WAYLAND_DISPLAY\""],
["准备 ROS 2","若没有下方文件，先打开本课的 ROS 官方安装说明，按 Ubuntu deb packages 的步骤设置语言、软件源并安装 Desktop 与开发工具。已配置 ROS 软件源后可用下方命令。source 只给当前终端加载环境。","sudo apt update\nsudo apt install git ros-humble-desktop ros-dev-tools\nsource /opt/ros/humble/setup.bash\necho \"$ROS_DISTRO\""]
],"另开一个终端，为什么找不到 ros2？","新终端没有继承前一终端的环境。重新 source 系统环境，确认输出 humble。WSL 用户还应确认自己已进入 Ubuntu。","WSL_DEPLOYMENT.md")
L("构建并启动第一台车","怎样把仓库里的文件变成能运行的机器人？","工作区是放源码和构建结果的文件夹。src 存放软件包，colcon 把可运行资源整理到 install。下文用个人目录作为示例。如果换了位置，统一修改进入工作区的那条 cd 命令。",[
["取得工程","在 Ubuntu 终端运行。已有工程时跳过 clone，在自己的目录中先用 git status 查看状态。","cd ~\ngit clone https://github.com/howe12/spark_sim_ws.git\ncd spark_sim_ws\ngit rev-parse --short HEAD"],
["安装依赖并构建","先退出 conda 环境。rosdep 根据包清单补依赖，初始化只做一次。bootstrap 脚本会加载 ROS 并调用 colcon。预期四个包完成。","source /opt/ros/humble/setup.bash\nbash scripts/install_deps.sh\nif [ ! -f /etc/ros/rosdep/sources.list.d/20-default.list ]; then sudo rosdep init; fi\nrosdep update\nbash scripts/bootstrap.sh"],
["终端 A · 启动仿真","保留这个终端。课程用独立的通信域与 Gazebo 端口，后续每个终端都要一致。同一网络中多人实验时为每组另选一组编号。",setup+"\n"+sim],
["终端 B · 核对","另开 Ubuntu 终端。等待实体 spark 生成后查看节点和话题。应看到 /diff_drive 和 /scan。完成后保留 A，继续第 4 课。",setup+"\nros2 node list\nros2 topic list"]
],"看不到窗口时，如何区分图形问题和启动失败？","先检查 DISPLAY、WSLg 和启动日志。结束 A 后加 gui:=false rviz:=false 重启，再看 /scan 是否有数据。无界面模式仍可能需要 OpenGL。","scripts/bootstrap.sh")
L("找到节点和话题","谁在发布雷达数据？","节点是执行一项工作的程序单元。话题是有名称的数据通道，消息类型规定每条数据有哪些字段。发布者发送，订阅者接收。一个话题可以有多个订阅者。",[
["列出参与者","保留基础仿真。在终端 B 运行，找到激光雷达发布者和消息类型。","ros2 node list\nros2 topic info /scan --verbose"],
["读一帧","只读取消息头。stamp 是时间，frame_id 是数据所用的参考坐标系。","ros2 topic echo /scan --once --field header"],
["测频率","观察几秒后用 Ctrl+C 结束当前测量。再测 /odom，比较两个频率。WSL 样例约为 11.9 Hz 和 50 Hz，实际值随负载变化。","ros2 topic hz /scan"]
],"为什么 /scan 能被建图和避障程序同时使用？","两者可以独立订阅相同类型的话题。使用 ros2 topic info 查看订阅者数量与 QoS 是否匹配。","TEST_MATRIX.md")
L("发送第一条速度指令","只发一次速度，车会走多远？","Twist 消息包含线速度 linear 和角速度 angular。底盘沿自身 x 轴前进，绕 z 轴旋转。这里仅操作隔离的 Gazebo 仿真。先确认只有本组的仿真驱动在接收指令，并且前方空旷。",[
["确认连接","在 B 查看订阅者，确认有差速驱动和 watchdog。保持 B 观察里程计，另开终端 C 加载课程环境。","ros2 topic info /cmd_vel --verbose\nros2 topic echo /odom --field pose.pose.position"],
["终端 C · 发一次","保持默认 0.8 秒超时，在空旷处发送一次。对比前后位置，记录位移。","ros2 topic pub --once /cmd_vel geometry_msgs/msg/Twist '{linear: {x: 0.2}}'"],
["主动停车","发送全零速度。停止 B 的观察后，用相同方法比较 0.1 m/s。理想匀速距离约为速度乘持续时间，实际还有加减速。","ros2 topic pub --once /cmd_vel geometry_msgs/msg/Twist '{}'"]
],"0.8 秒是否代表车辆一定已完全静止？","这是无新命令时的触发阈值。一次 WSL 实验约 0.84 秒收到零指令，总位移约 0.159 米，之后还有制动过程。",pkg+"scripts/cmd_vel_watchdog.py")
L("写一个 Python 观察节点","程序怎样在新数据到来时自动工作？","订阅节点把处理函数注册给 ROS。消息到达时，执行器调用这个函数。持续状态用话题，短请求用 Service，耗时且需要反馈和取消的导航任务适合 Action。",[
["终端 B · 运行 Python","保持仿真开启，整段粘贴到 Bash。程序收到第一条里程计消息后打印一次并退出。没有输出时用 Ctrl+C 返回。","/usr/bin/python3 - <<'PY'\nimport rclpy\nfrom nav_msgs.msg import Odometry\nrclpy.init()\nnode = rclpy.create_node('spark_reader')\ndef report(msg):\n    p = msg.pose.pose.position\n    print(f'x={p.x:.3f}, y={p.y:.3f} m')\nsub = node.create_subscription(Odometry, '/odom', report, 10)\nrclpy.spin_once(node, timeout_sec=8.0)\nnode.destroy_node()\nrclpy.shutdown()\nPY"],
["换一个字段","将打印位置的一行替换为 print(msg.twist.twist.linear.x)，比较静止时和运动时结果。再查看仿真提供的服务。","ros2 service list\nros2 action list"]
],"为什么变量 p 没有直接保存整个消息？","msg 还包含时间、参考系、速度和协方差。p 只取出位姿里的位置部分。可以用 ros2 interface show nav_msgs/msg/Odometry 验证结构。",pkg+"scripts/nav2_classroom_goal.py")
L("区分物理世界与数据视图","Gazebo 里有桌子，为什么 RViz 看不到？","Gazebo 的 world 决定桌椅和墙体的位置。RViz 只绘制你选择的消息和模型。即使两个窗口对着同一台车，也会看到不同的内容。",[
["检查场景","启动基础仿真。在 Gazebo 找到 spark，在 RViz 将 Fixed Frame 设为 odom，添加 LaserScan 并选择 /scan。"],
["切换视角","只移动 Gazebo 观察相机，比较 /odom 是否变化。需要跟随机器人时，在同一仿真环境执行下方命令。","gz camera -c gzclient_camera -f spark"],
["排查空白","若 RViz 没有点，检查 /scan 的 frame_id、时间、Fixed Frame 和 Reliability。先试 Best Effort 接收雷达。"]
],"关闭 RViz 后雷达还会发布吗？","一般会。只要 Gazebo 与传感器插件仍在运行，可以在终端用 ros2 topic hz /scan 验证。",pkg+"launch/spark_gazebo.launch.py")
L("拆开机器人模型","激光雷达如何固定在车上？","URDF 用 link 表示刚体，joint 描述刚体的连接。visual 决定显示，collision 用于碰撞计算，inertial 描述质量与惯量。Xacro 允许把重复部件写成模板。",[
["从入口追踪","回到原来的 Spark 工作区根目录查看模型入口及传感器定义。先找 include，再找到 parent、child 和 origin。","grep -nE 'include|lidar|camera' src/spark_gazebo/urdf/spark_gazebo.urdf.xacro\ngrep -nE 'joint|origin|frame' src/spark_gazebo/urdf/lidar_sim.urdf"],
["对照运行结果","查看 TF 中底盘原点到雷达的相对位置，读出 z 分量，结束时按 Ctrl+C。","ros2 run tf2_ros tf2_echo base_footprint laser_frame"]
],"为什么安装关节的 z 值和扫描高度可能不同？","雷达外壳、扫描坐标系和底盘参考点各自可能有偏移。要把整条坐标链上的变换组合起来。",pkg+"urdf/lidar_sim.urdf")
L("用两个轮子转弯","怎样让机器人原地旋转？","把左右轮沿地面的速度记为 vL、vR，轮距为 L。车体前进速度 v = (vR + vL) / 2，转速 ω = (vR − vL) / L。左右轮反向等速时，平均速度为零。",[
["调整轮速","拖动本页滑块，先让两轮等速，再让一轮停下，最后反向等速。记录 v 和 ω 的符号。这里采用理想无滑移模型，轮距取自 Spark 的差速插件。"],
["在仿真中验证","只在空旷处、默认超时开启时运行一次。观察车头朝向，比较 /odom 的角速度。","ros2 topic pub --once /cmd_vel geometry_msgs/msg/Twist '{angular: {z: 0.4}}'"]
],"轮距增大一倍，保持两轮线速度不变会怎样？","线速度不变，角速度减半。车体旋转相同角度时，两侧车轮需要走出更大的距离差。",pkg+"urdf/spark_base_sim.urdf")
L("读懂激光雷达","一排距离值怎样画出墙壁？","LaserScan 中第 i 束光的角度是 angle_min + i × angle_increment。距离 r 对应的平面坐标为 x = r cos θ，y = r sin θ。先排除非有限值和量程外的读数。",[
["查看量程","记录角度范围和距离上下限，角度单位为弧度。","ros2 interface show sensor_msgs/msg/LaserScan\nros2 topic echo /scan --once --no-arr"],
["推算一个点","假设一束光在正前方量得 2 米，则点为 (2, 0)。把方向改为正左方，预测坐标。再在 RViz 中对照两侧桌腿。"]
],"雷达前方没有回波，就能确认地面完全空旷吗？","不能。二维雷达仅探测一个扫描平面，低于或高于该平面的物体可能被漏掉。",pkg+"urdf/lidar_sim.urdf")
L("用里程计估计位移","前进方向为什么有时主要改变 y？","速度指令在车体坐标系表达，而里程计用自己的参考系记录位置。起始朝向会影响位移分量。IMU 提供角速度、线加速度等数据，可用来观察运动变化。",[
["取两组位置","仿真静止时读一次，执行第 5 课的小步前进后再读一次。计算两次位置之差。","ros2 topic echo /odom --once --field pose.pose.position"],
["计算距离","平面距离等于 √(Δx² + Δy²)。比较它与速度乘时间的估计值。检查 IMU 消息中的角速度。","ros2 topic echo /imu_data --once --field angular_velocity"]
],"沿一圈返回起点，起终点距离代表总路程吗？","起终点距离只代表净位移大小。估计路程要对连续位置样本间的距离求和，并考虑测量噪声。",pkg+"scripts/drive_classroom_loop.py")
L("把传感器放到同一张图上","机器人转弯时，墙为什么不应该跟着转？","TF 保存坐标系之间随时间变化的关系。激光点先从 laser_frame 变换到底盘，再转入 odom。建图或定位程序还会提供 map 到 odom 的变换。",[
["检查固定安装","测量雷达到车体的关系，转动车辆后应基本不变。使用 Ctrl+C 停止。","ros2 run tf2_ros tf2_echo base_link laser_frame"],
["检查运动关系","在另一个终端用第 5 课方法短距离前进，此处的平移应改变。","ros2 run tf2_ros tf2_echo odom base_footprint"],
["记录坐标链","画出 map、odom、base_footprint、base_link 和 laser_frame 的关系。在下一课启动 SLAM 后再查询 map 到 odom。"]
],"只有基础仿真时查不到 map，应该先改 URDF 吗？","先确认是否已经启动建图或定位节点。基础仿真通常仅提供里程计及其下游的车体变换。","TEST_MATRIX.md")
L("从一帧扫描到栅格地图","看不到的区域应该涂成空地吗？","SLAM 同时估计位姿和地图。把地面切成小格，光束通过的部分支持空闲判断，回波附近支持占用判断。未观测区域要保留未知状态。",[
["终端 A · 切换模式","先用 Ctrl+C 结束已有基础仿真，等待退出。新启动文件会自带 Gazebo，避免重复创建机器人。",slam],
["终端 B · 查看地图","等雷达注册后读地图元数据。width 与 height 是格数，resolution 是每格米数。","ros2 topic echo /map --once --qos-durability transient_local --field info"],
["算出范围","某次静止样例为 138 × 124 格，每格 0.05 米。矩形大小为 6.90 × 6.20 米。13,385 格仍未知，占约 78.2%。记录你自己的结果。"]
],"为什么地图已经发布也不能直接导航到教室前方？","发布只说明有观测。目标可能还在图外、未知区，或没有已知的连通通道。",pkg+"config/slam_toolbox_2d.yaml")
L("手动探索与保存地图","怎样把第一次地图带到下次实验？","以小速度绕开桌椅，让相邻扫描看到一些相同的墙角。回到已走过的区域有助于发现累计误差。保存前先停车，保持 SLAM 运行。",[
["终端 B · 遥控","按 i 前进、j 或 l 转向、k 停车。保持终端焦点，观察 RViz 地图。完成后按 k，再按 Ctrl+C 结束遥控。","ros2 run teleop_twist_keyboard teleop_twist_keyboard --ros-args -p speed:=0.15 -p turn:=0.4"],
["保存新样本","使用独立目录避免覆盖旧图。从工作区根目录执行，保留打印出的绝对路径。","MAP_DIR=\"$PWD/outputs/$(date +%Y%m%d_%H%M%S)\"\nros2 run spark_gazebo save_2d_map.sh \"$MAP_DIR\" classroom\necho \"$MAP_DIR\"\ncat \"$MAP_DIR/classroom.yaml\""],
["检查文件","PGM 保存栅格图像，YAML 保存分辨率、原点和阈值。把两者一起移动。需要继续优化历史轨迹时还需另存位姿图。"]
],"为什么先关 SLAM 再保存容易失败？","保存脚本要订阅正在发布的 /map。节点退出后，保存器可能收不到地图。",pkg+"scripts/save_2d_map.sh")
L("自动绕场与回环","按距离绕行一圈等于自主避障吗？","绕场脚本根据里程计转向并走完五段预设距离。它依赖初始位姿和固定场地。运行时没有 Nav2 帮它绕开新增障碍。",[
["重置场景","若尚未学习建图，只需在默认初始位置启动第 3 课的基础仿真，先观察五段运动。完成第 13、14 课后，再保存手动地图并重启第 13 课的建图场景。关闭其他速度发布程序，保持默认停车保护。"],
["终端 B · 绕场","观察每段起止坐标。遇到碰撞、持续打滑或偏离通道时中断脚本并发零速度。出现 timeout 应记录为未完成。","ros2 run spark_gazebo drive_classroom_loop.py"],
["比较地图","在建图模式下，出现 classroom loop done 且车已停稳后，用第 14 课命令另存地图。对比两图的墙线重影、门口连通性和未知区域，标记一处可疑位置。"]
],"回到同一个物理位置，为什么图上可能有两面墙？","运动估计误差或错误匹配可能把同一面墙投到不同位置。可减速重走并检查 TF、时间戳和回环匹配。",pkg+"scripts/drive_classroom_loop.py")
L("在已知地图里找到自己","第一次定位为什么要给出一个大概位置？","AMCL 用许多带方向的位置假设表示不确定性。它预测机器人移动后的位置，再根据激光与地图的吻合程度更新权重。重复排列的桌椅容易产生多个相似的候选位置。",[
["终端 A · 重新开车","保存地图并关闭 SLAM 及仿真。重启基础仿真，只开一份导航视图。",sim+" rviz:=false"],
["终端 B · 加载内置地图","这是带地图的定位模式。等节点激活后，在 RViz 选 2D Pose Estimate，在 (0, −4.2) 附近按住鼠标朝地图上方拖动，表示朝向 +Y。",nav],
["终端 C · 观察定位","检查 AMCL 状态和估计。雷达点应贴合墙体，若明显错位请重新给初始位姿。","ros2 lifecycle get /amcl\nros2 topic echo /amcl_pose --once --qos-durability transient_local"]
],"正在探索新环境和在已知地图中定位，可以随意同时启动吗？","本实验分开运行。两个节点同时提供 map 到 odom 的变换，会让观察结果难以解释。",pkg+"launch/nav2_classroom.launch.py")
L("读懂规划路径与代价","路口看起来能走，为什么机器人宁愿绕路？","NavFn 在全局代价地图上找路，DWB 评估短时间内可执行的速度。膨胀层给靠近障碍物的区域增加代价。膨胀半径与机器人实体半径代表不同概念。",[
["读图","在本页地图选择目标 1。比较最近占用栅格中心距离、0.18 米机器人半径与 0.30 米膨胀半径。切换两个圆圈观察差异。"],
["查看规划器","沿用上一课，在终端 C 检查参数。在 RViz 添加 /plan 和局部代价地图，待下一课发出目标时观察。","ros2 param get /planner_server GridBased.plugin\nros2 param get /controller_server FollowPath.plugin\nros2 topic list | grep -E 'costmap|plan'"]
],"距离障碍物 0.24 米一定会导航失败吗？","无法据此判断。栅格有面积，定位存在误差，局部代价、实际轮廓和到达容差也会影响结果。",pkg+"config/nav2_params.yaml")
L("让 Spark 完成四点巡航","任务已接收和任务已成功有什么区别？","导航 Action 能反馈进展与最终结果。脚本设定内置教室的初始位姿并依次发送四个目标。任何一段失败都要保留原始结果。",[
["复核起点","使用第 16 课未移动的默认场景。确认没有遥控程序或绕圈脚本在发速度。先查看导航服务状态。","ros2 lifecycle get /planner_server\nros2 lifecycle get /controller_server\nros2 lifecycle get /bt_navigator"],
["终端 C · 执行","保持 A 和 B 运行。记录每段目标与 TaskResult。脚本结束时会关闭导航生命周期，重试请重新启动导航和场景。","ros2 run spark_gazebo nav2_classroom_goal.py"],
["复盘","预期有 4 条 SUCCEEDED。若卡住，在 RViz 取消目标并确认停车，必要时停止仿真。记录第一个失败点的 /plan、局部代价和姿态。不要只看进程退出码。"],
["进阶 · 换用自己的地图","新开一轮基础仿真。终端 B 把 MAP_DIR 设为第 14 课实际输出目录，再启动下方命令。用 RViz 在新图上重新指定起点和目标。不要运行固定坐标脚本。","ros2 launch spark_gazebo nav2_classroom.launch.py map:=\"$MAP_DIR/classroom.yaml\" rviz:=true"]
],"四次显示目标已接受，可以记作 4/4 吗？","等每段的最终结果，并核对实际运动。还要单独记录碰撞、恢复和耗时。",pkg+"scripts/nav2_classroom_goal.py")
L("桌腿为什么消失了","雷达装得更高，看到的障碍物会更多吗？","同一张桌子在不同高度的截面不同。课程基线把安装关节放在 0.70 米，参考组调整到 0.08 米。扫描平面的实际高度还受模型内部偏移影响。",[
["先找变量","在工作区中只读比较两组雷达模型。记录变化的关节和坐标。不要直接执行覆盖配置的版本切换脚本。","diff -ru src/spark_gazebo/course/student/urdf src/spark_gazebo/course/teacher/urdf | head -80"],
["设计单变量实验","在独立实验副本里只调整雷达安装高度。每次重新启动模型，确认 TF 后按相同路线重建地图。比较同一张桌子附近的雷达点和地图。"],
["记录证据","记录安装高度、实际扫描高度、可见桌腿数和最窄通道。现成师生两图可用于提出假设，不能单独证明因果。"]
],"为什么调整雷达高度后还要重建地图？","原图可能来自不同高度的截面。新扫描与旧图差异会同时影响定位和避障。",pkg+"course/student/TASK.md")
L("排查底盘点头","前进时能保持平稳，为什么一刹车就晃？","加减速时，惯性和地面支撑共同影响俯仰。先检查支撑轮是否触地，再研究质量、质心和接触阻尼。底盘质量 0.001 kg 是待诊断的教学基线。",[
["检查结构","在两个版本中查找 caster、mass 与惯性字段。根据车轮最低点判断支撑是否有效。","grep -rnE 'caster|mass|inertia' src/spark_gazebo/course/student/urdf | head -30"],
["采集反馈","在基础仿真里从侧面观察第 5 课的启停过程。同步观察绕 y 轴的角速度，记录峰值和恢复时间。","ros2 topic echo /imu_data --field angular_velocity.y"],
["提出改进","先试支撑几何，再试速度变化率。每次保留相同起始位置、速度和持续时间，比较振动幅度与转弯能力。"]
],"抬高阻尼就一定更好吗？","过强的阻尼也会妨碍转向。还需要检查同一组配置能否通过弯道。",pkg+"course/teacher/SOLUTION.md")
L("做一次可复现的优化","如何证明调整参数真的有效？","给机器人更大的障碍物代价可能改善转弯间距，也可能使狭窄通道更难通过。把结果写成假设、改动、观察和解释。",[
["建立基线","按第 18 课保存四段结果。用下方记录表写下提交、地图、耗时和异常。"],
["只改一组参数","用实验副本比较 inflation_radius 取 0.22 和 0.30 米时的表现。固定地图、初始位姿和速度限制。重启后检查生效参数。","ros2 param list /local_costmap/local_costmap | grep inflation"],
["提交报告","附相同视角截图、原始参数、变更差异和失败案例。按问题定位 20%、稳定性 20%、导航表现 30%、实验数据 20%、复现说明 10% 自评。"]
],"改了雷达高度、地图和速度后成功了，能否断言是速度起作用？","不能。保留对照组，每次只改变一个因素，再检查效果能否重复出现。",pkg+"course/README.md")
L("看见颜色与深度","一张彩色图为什么不能直接告诉你距离？","RGB 记录颜色，深度图为像素提供距离信息。对齐让两种数据对应同一视线。点云把深度与相机内参组合成三维坐标。",[
["终端 A · 重启相机模式","先结束已有导航和仿真，重新启动带模拟 D435 的场景。",sim+" camera:=true"],
["终端 B · 验证数据","查看话题后测彩色图频率。Ctrl+C 结束，再将最后一行的话题替换为深度图和点云话题分别测量。","ros2 topic list | grep camera\nros2 topic hz /camera/color/image_raw"],
["验证内容","在 RViz 添加 Image 和 PointCloud2，选择 /camera/aligned_depth_to_color/image_raw 与 /camera/depth/color/points。记录分辨率、帧率和视角，比较近处与远处桌腿。"]
],"话题出现在列表就算相机工作正常吗？","还应验证有连续消息、时间戳递增、画面有内容、点云的坐标变换可用。","TEST_MATRIX.md")
L("用 RGB-D 构建三维地图","换一条路线后，怎样辨认已经到过的地方？","RTAB-Map 把图像、深度和运动估计组成带位姿的观测，尝试识别重复经过的地点。先确认上节的输入都有数据。本课是拓展实验。",[
["检查配置","工程默认配置含旧路径，启动文件还带清库参数。这里直接运行节点，给本轮实验新建独立目录。先确认已装 rtabmap_slam。","ros2 pkg prefix rtabmap_slam\nros2 topic list | grep camera"],
["终端 B · 使用独立数据库","保留第 22 课的仿真。从工作区根目录运行，先读配置再覆盖 database_path。节点启动后确认日志中的实际数据库位置。","DB_DIR=$(mktemp -d \"$HOME/spark-rgbd.XXXXXX\") && echo \"$DB_DIR\" && ros2 run rtabmap_slam rtabmap --ros-args --params-file src/spark_gazebo/config/rtabmap_3d.yaml -p database_path:=\"$DB_DIR/room.db\" -r rgb/image:=/camera/color/image_raw -r rgb/camera_info:=/camera/color/camera_info -r depth/image:=/camera/aligned_depth_to_color/image_raw -r depth/camera_info:=/camera/aligned_depth_to_color/camera_info -r scan:=/scan -r odom:=/odom"],
["采集和检查","按第 14 课低速遥控，回到初始视角。先停车再结束建图。查看数据库大小与日志，记录是否出现回环。","ls -lh \"$DB_DIR/room.db\""]
],"生成了数据库就说明建图质量合格吗？","还要检查有效帧数量、轨迹连贯性和重复区域的对齐情况。",pkg+"launch/slam_rtabmap.launch.py")
L("综合任务 · 教室巡检","机器人在去讲台途中收到“先停一下”，应该如何响应？","把自然语言拆成可观察的动作。先定位，再导航、取消、重新选点并确认到达。这里用人工在 RViz 下达任务，设计后续智能体需要的接口。工程未接入语音模型。",[
["写出任务","在内置地图上选两个空旷位置 A 和 B。写明起点、终点、成功条件、取消条件，以及定位失败时的处理。"],
["执行一次改道","按第 16 课启动定位。在 RViz 发送单点目标 A，途中通过导航面板取消，确认任务状态和 /odom 已停稳后再发 B。记录下达取消到停车的时间。"],
["提交作品","导出记录表，附一张标注地图、一段运行录像和一次失败分析。区分已完成动作、设计中的功能和本轮未测项目。最后停止本组节点。"]
],"为什么只发一条零速度不能替代取消导航？","导航控制器可能在下一周期继续发速度。需要取消上层目标，等待结果，再确认底盘已经停止。",pkg+"scripts/nav2_classroom_goal.py")
