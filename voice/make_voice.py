# 四国めたん（ノーマル）で voice_script.json からmp3を作る。
# 使い方: VOICEVOXアプリ（またはエンジン）を起動したまま
#   python make_voice.py
# → このフォルダに m_xxxxxxxx.mp3 などが作られます（mp3化には ffmpeg が必要。無ければ .wav で保存）
import json, os, subprocess, urllib.request, urllib.parse, shutil
HOST = "http://127.0.0.1:50021"
SPEAKER = 2   # 四国めたん ノーマル
here = os.path.dirname(os.path.abspath(__file__))
items = json.load(open(os.path.join(here, "voice_script.json"), encoding="utf-8"))
def post(path, data=None):
    req = urllib.request.Request(HOST + path, data=data, method="POST", headers={"Content-Type": "application/json"})
    return urllib.request.urlopen(req, timeout=120).read()
ff = shutil.which("ffmpeg")
for i, it in enumerate(items, 1):
    out = os.path.join(here, it["file"])
    if os.path.exists(out): continue
    q = post("/audio_query?speaker=%d&text=%s" % (SPEAKER, urllib.parse.quote(it["text"])))
    q = json.loads(q); q["speedScale"] = 0.95
    wav = post("/synthesis?speaker=%d" % SPEAKER, json.dumps(q).encode())
    if ff:
        subprocess.run([ff, "-y", "-loglevel", "error", "-i", "pipe:0", "-b:a", "64k", out], input=wav, check=True)
    else:
        open(out.replace(".mp3", ".wav"), "wb").write(wav)
    print(i, "/", len(items), it["file"])
print("完了")
