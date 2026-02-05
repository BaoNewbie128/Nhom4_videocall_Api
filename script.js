// Cấu hình Client
const client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });

// Các biến lưu trữ track (âm thanh/hình ảnh)
let localTracks = {
  videoTrack: null,
  audioTrack: null,
};

// Thông tin kết nối
const options = {
  appId: "39cf8f4ed9814b7586144f713629166f", // <--- DÁN APP ID CỦA BẠN VÀO ĐÂY
  channel: "demo-channel", // Tên phòng họp
  token: null, // Để null nếu dùng chế độ App ID only (Testing mode)
  uid: null, // Để null để Agora tự tạo ID cho user
};

const joinBtn = document.getElementById("join-btn");
const leaveBtn = document.getElementById("leave-btn");

// --- HÀM THAM GIA CUỘC GỌI ---
async function joinCall() {
  try {
    // 1. Tham gia vào channel
    options.uid = await client.join(
      options.appId,
      options.channel,
      options.token,
      options.uid,
    );
    console.log("Đã tham gia với UID:", options.uid);

    // 2. Tạo microphone và camera track
    [localTracks.audioTrack, localTracks.videoTrack] =
      await AgoraRTC.createMicrophoneAndCameraTracks();

    // 3. Hiển thị video của chính mình lên giao diện
    localTracks.videoTrack.play("local-player");

    // 4. Publish (phát) âm thanh và hình ảnh lên server để người khác thấy
    await client.publish(Object.values(localTracks));
    console.log("Đã publish thành công!");

    // Cập nhật trạng thái nút bấm
    joinBtn.disabled = true;
    leaveBtn.disabled = false;
  } catch (error) {
    console.error("Lỗi khi tham gia:", error);
  }
}

// --- HÀM RỜI CUỘC GỌI ---
async function leaveCall() {
  // 1. Dừng và đóng các track local (camera/mic)
  for (trackName in localTracks) {
    var track = localTracks[trackName];
    if (track) {
      track.stop();
      track.close();
      localTracks[trackName] = null;
    }
  }

  // 2. Rời khỏi channel
  await client.leave();
  console.log("Đã rời cuộc gọi");

  // Xóa video hiển thị
  document.getElementById("local-player").innerHTML = "<p>Bạn (Local)</p>"; // Reset label

  // Cập nhật nút bấm
  joinBtn.disabled = false;
  leaveBtn.disabled = true;
}

// --- XỬ LÝ KHI CÓ NGƯỜI KHÁC THAM GIA ---
client.on("user-published", async (user, mediaType) => {
  // Subscribe (đăng ký nhận) dữ liệu từ user đó
  await client.subscribe(user, mediaType);
  console.log("Đã subscribe user:", user.uid);

  // Nếu là video
  if (mediaType === "video") {
    // Lấy video track của họ
    const remoteVideoTrack = user.videoTrack;

    // Phát video vào thẻ div remote-player
    // Lưu ý: Agora tự động tạo thẻ video bên trong div này
    remoteVideoTrack.play("remote-player");
  }

  // Nếu là âm thanh
  if (mediaType === "audio") {
    const remoteAudioTrack = user.audioTrack;
    remoteAudioTrack.play();
  }
});

// --- XỬ LÝ KHI NGƯỜI KHÁC RỜI ĐI ---
client.on("user-unpublished", (user) => {
  console.log("User đã thoát:", user.uid);
  // Xóa video của họ khỏi giao diện (nếu cần thiết, Agora SDK thường tự xử lý việc dừng play)
  // Ở đây ta có thể clear thẻ div nếu muốn giao diện sạch sẽ
});

// Gán sự kiện cho nút bấm
joinBtn.addEventListener("click", joinCall);
leaveBtn.addEventListener("click", leaveCall);
