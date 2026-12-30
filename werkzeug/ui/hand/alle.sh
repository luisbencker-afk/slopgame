#!/bin/bash
# alle.sh <schlüssel> : Büste nach b/<schlüssel>0.png. Klassen und Gegner aus ihrer teile.npz, Fusionen (a+b) frisch zusammengesetzt
S=/tmp/claude-0/s/861974473491/scratchpad; D=$S/hs; k=$1; n=${k/+/_}; [ -f $D/b/${n}0.png ] && exit 0
if [[ $k == *+* ]]; then W=$D/b/w_$n; mkdir -p $W; cd /home/user/slopgame/werkzeug/figuren; FIGUR=fus_$n timeout 200 python3 kombi.py $S/figuren $W $k > $D/b/$n.txt 2>&1; Q=$W; cam=-16,6,8.4,1.85
else for Q in $S/figuren/$k $S/hr/f/$k; do [ -f $Q/teile.npz ] && break; done; [ $k = wache ] && Q=$S/mini; cam=-16,6,8.2,1.8; case $k in wolf|luchs|leitwolf) cam=-28,8,8.0,1.0;; kraehe) cam=-20,8,8.0,1.3;; koloss|hydra|mauerlos) cam=-14,5,9.4,1.8;; koenig|eberhart|hauptmann|witwe) cam=-14,5,9.0,2.0;; esac; fi
cd $Q && nice timeout 300 python3 $D/figur.py $D/b/$n 480 560 20 $cam >> $D/b/$n.txt 2>&1; [[ $k == *+* ]] && rm -f $Q/teile.npz
