let mediaRecorder = null;
let audioContext = null;
let currentStream = null;
let isRecording = false; // 记录当前状态

const actionBtn = document.getElementById("actionBtn");
const statusDiv = document.getElementById("status");

actionBtn.addEventListener("click", () => {
  // ======= 状态一：如果当前没在录音，点击则【开始录音】 =======
  if (!isRecording) {
    isRecording = true;
    statusDiv.innerText = "正在硬核录音中...再次点击按钮即可结束并下载。";

    // 切换按钮皮肤到红色录音状态
    actionBtn.innerText = "🛑 录好了，就到这（立刻下载）";
    actionBtn.className = "btn recording-state";

    chrome.tabCapture.capture({ audio: true, video: false }, (stream) => {
      if (!stream) {
        statusDiv.innerText = "捕获失败，请确保当前网页正在播放声音！";
        resetUI();
        return;
      }

      currentStream = stream;
      audioContext = new AudioContext();
      const streamSource = audioContext.createMediaStreamSource(stream);
      streamSource.connect(audioContext.destination);

      mediaRecorder = new MediaRecorder(stream);
      const chunks = [];
      mediaRecorder.ondataavailable = (e) => chunks.push(e.data);

      mediaRecorder.onstop = () => {
        statusDiv.innerText = "🎉 录制成功！正在导出文件...";
        const blob = new Blob(chunks, { type: "audio/wav" });
        const url = URL.createObjectURL(blob);

        const a = document.createElement("a");
        a.href = url;
        a.download = `MyAudioPlugin_${new Date().getTime()}.wav`;
        a.click();

        // 彻底清理通道
        if (currentStream) {
          currentStream.getTracks().forEach((track) => track.stop());
        }
        if (audioContext) {
          audioContext.close();
        }

        setTimeout(() => {
          statusDiv.innerText = "无视防录音机制，直接录制页面声音";
          resetUI();
        }, 2000);
      };

      mediaRecorder.start();
    });

    // ======= 状态二：如果正在录音，点击则【强行停止并下载】 =======
  } else {
    if (mediaRecorder && mediaRecorder.state === "recording") {
      mediaRecorder.stop(); // 这会直接触发上面的 onstop 自动下载
    }
  }
});

// 重置按钮到初始状态
function resetUI() {
  isRecording = false;
  actionBtn.innerText = "点击开始捕获";
  actionBtn.className = "btn start-state";
  mediaRecorder = null;
  audioContext = null;
  currentStream = null;
}
