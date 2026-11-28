#!/bin/bash
curl -s -o /dev/null localhost:4180/nova/ || (cd /home/claude/work2/base/codigo/dist && nohup python3 -m http.server 4180 >/dev/null 2>&1 &)
[ -d /home/claude/work/basebuild/dist ] && (curl -s -o /dev/null localhost:4182/nova/ || (cd /home/claude/work/basebuild/dist && nohup python3 -m http.server 4182 >/dev/null 2>&1 &))
sleep 1
curl -s -o /dev/null localhost:4191/ || (nohup python3 -m http.server 4191 -d /home/claude/work/ref >/dev/null 2>&1 &)
