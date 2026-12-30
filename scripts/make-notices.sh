#!/bin/sh
# Regenerates the short MP4 notices that players show when an action entry is selected.
# Needs ffmpeg with drawtext (libfreetype). Avoid , : ' % in the texts (drawtext escaping).
set -e
cd "$(dirname "$0")/.."

FONT="${FONT:-/System/Library/Fonts/Helvetica.ttc}"
[ -f "$FONT" ] || FONT="/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"

ONLY="${ONLY:-}" # e.g. ONLY="confirm deleted" regenerates just those names
make() { # name line1 line2
  if [ -n "$ONLY" ]; then case " $ONLY " in *" $1 "*) ;; *) return 0 ;; esac; fi
  mkdir -p assets/notices
  ffmpeg -y -loglevel error \
    -f lavfi -i "color=c=0x14161c:s=1280x720:d=4:r=24" \
    -f lavfi -i "anullsrc=r=44100:cl=stereo" \
    -vf "drawtext=fontfile=$FONT:text='$2':fontcolor=white:fontsize=48:x=(w-text_w)/2:y=h/2-60,drawtext=fontfile=$FONT:text='$3':fontcolor=0x9aa3b2:fontsize=32:x=(w-text_w)/2:y=h/2+20" \
    -t 4 -c:v libx264 -pix_fmt yuv420p -preset veryslow -crf 28 -c:a aac -b:a 32k -movflags +faststart -shortest \
    "assets/notices/$1.mp4"
}

make ok      "Anfrage gesendet"             "Kurz warten und den Titel dann neu öffnen"
make wait    "Schon angefordert"            "Kurz warten und den Titel dann neu öffnen"
make err     "Das hat nicht geklappt"       "Bitte später noch einmal versuchen"
make confirm "Wirklich vom Server löschen?" "Titel neu öffnen und „Löschen bestätigen“ wählen"
make deleted "Vom Server gelöscht"          "Die Datei wurde entfernt"

ls -la assets/notices/
