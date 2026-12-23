document.addEventListener("DOMContentLoaded", function() {
    var music = document.getElementById("background-music");
    var toggleButton = document.getElementById("music-toggle");
    music.volume = 0.1; // ตั้งค่าเสียงเริ่มต้นที่ 10%
    var isPlaying = false;
    var clickCount = 0;

    // พยายามเล่นเพลงทันทีที่หน้าเว็บโหลด
    music.play().then(function() {
        // ถ้าเพลงเล่นได้โดยไม่มีปัญหา
        isPlaying = true; // ตั้งค่าสถานะว่าเพลงกำลังเล่นอยู่
        toggleButton.textContent = "🔊"; // ตั้งค่าปุ่มเป็นสัญลักษณ์เสียงเปิด
    }).catch(function(error) {
        // ถ้าไม่สามารถเล่นเพลงได้ (เช่น เบราว์เซอร์ป้องกัน autoplay)
        console.log("Autoplay was prevented. User interaction is required to play the music.");
    });

    // ฟังก์ชันที่ใช้เล่นเพลง
    function playMusic() {
        if (!isPlaying) {
            music.play().then(function() {
                isPlaying = true;
                toggleButton.textContent = "🔊"; 
            }).catch(function(error) {
                console.log("Autoplay was prevented. User interaction is required to play the music.");
            });
        }
    }

    // ฟังก์ชันที่ใช้คลิก
    function handleClick() {
        clickCount++;
        if (clickCount <= 2) {
            playMusic();
        }
        if (clickCount > 2) {
            document.removeEventListener("click", handleClick);
        }
    }

    // เพิ่ม event listener ที่คลิกที่ไหนก็ได้ในเอกสาร
    document.addEventListener("click", handleClick);

    // ฟังก์ชันเพื่อสลับเพลง
    window.toggleMusic = function() {
        if (isPlaying) {
            music.pause();
            toggleButton.textContent = "🔇"; 
        } else {
            playMusic(); // ใช้ฟังก์ชัน playMusic เพื่อเริ่มเล่นเพลง
        }
        isPlaying = !isPlaying;
    }
});
