#!/usr/bin/python3
"""Stop the robot when /cmd_vel updates stop arriving.

The Gazebo diff_drive plugin keeps applying the last Twist until a new one
arrives.  Terminal teleop has no key-release event, so holding a key produces
repeated keypresses, and releasing it leaves the last command latched.  This
node publishes a zero Twist if no non-zero /cmd_vel message arrived within
the configured timeout.
"""

import rclpy
from geometry_msgs.msg import Twist
from rclpy.node import Node


class CmdVelWatchdog(Node):

    def __init__(self):
        super().__init__('cmd_vel_watchdog')
        self.declare_parameter('timeout', 0.8)
        self.timeout = float(self.get_parameter('timeout').value)
        self.pub = self.create_publisher(Twist, '/cmd_vel', 10)
        self.sub = self.create_subscription(Twist, '/cmd_vel', self.on_cmd, 10)
        self.last_cmd_time = None
        self.moving = False
        self.create_timer(0.05, self.tick)
        self.get_logger().info(
            f'cmd_vel watchdog enabled, timeout={self.timeout:.2f}s'
            if self.timeout > 0.0 else 'cmd_vel watchdog disabled')

    def on_cmd(self, msg):
        if self.timeout <= 0.0:
            return
        self.last_cmd_time = self.get_clock().now()
        self.moving = any(abs(v) > 1e-6 for v in (
            msg.linear.x, msg.linear.y, msg.linear.z,
            msg.angular.x, msg.angular.y, msg.angular.z,
        ))

    def tick(self):
        if self.timeout <= 0.0 or not self.moving or self.last_cmd_time is None:
            return
        elapsed = (self.get_clock().now() - self.last_cmd_time).nanoseconds * 1e-9
        if elapsed > self.timeout:
            self.pub.publish(Twist())
            self.moving = False
            self.get_logger().warn(
                f'no /cmd_vel for {self.timeout:.2f}s, publishing zero velocity')


def main():
    rclpy.init()
    node = CmdVelWatchdog()
    try:
        rclpy.spin(node)
    except KeyboardInterrupt:
        pass
    finally:
        node.destroy_node()
        if rclpy.ok():
            rclpy.shutdown()


if __name__ == '__main__':
    main()
