document.addEventListener('DOMContentLoaded', () => {
    const popup = document.getElementById('popup');
    const closePopupBtn = document.getElementById('closePopupBtn');
    const profileContainer = document.querySelector('.profile-container');

    // เปิด popup
    function openPopup() {
        popup.style.display = 'flex';
        profileContainer.classList.add('blur'); // เพิ่มคลาส blur
    }

    // ปิด popup
    function closePopup() {
        popup.style.display = 'none';
        profileContainer.classList.remove('blur'); // ลบคลาส blur
    }

    // คลิกปิด popup
    closePopupBtn.addEventListener('click', closePopup);

    // คลิกที่พื้นหลังของ popup ปิด popup
    popup.addEventListener('click', (event) => {
        // ตรวจสอบว่าคลิกที่พื้นหลัง ไม่ใช่เนื้อหาของ popup
        if (event.target === popup) {
            closePopup();
        }
    });

    // เปิด popup เมื่อหน้าโหลด
    openPopup(); // หรือใช้ trigger อื่นๆ เช่นปุ่มที่คลิก
});
