document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const nationalId = document.getElementById('nationalId').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    const messageDiv = document.getElementById('message');
    messageDiv.className = 'message';

    // بررسی تطابق رمز عبور
    if (password !== confirmPassword) {
        messageDiv.className = 'message error';
        messageDiv.textContent = 'رمز عبور و تکرار آن مطابقت ندارند';
        return;
    }

    try {
        const response = await fetch('/api/auth/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ nationalId, password }),
        });

        const data = await response.json();

        if (data.success) {
            messageDiv.className = 'message success';
            messageDiv.textContent = 'ثبت‌نام با موفقیت انجام شد. در حال انتقال به صفحه ورود...';

            // انتقال به صفحه ورود
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 2000);
        } else {
            messageDiv.className = 'message error';
            messageDiv.textContent = data.error;
        }
    } catch (error) {
        messageDiv.className = 'message error';
        messageDiv.textContent = 'خطا در اتصال به سرور';
        console.error('Register error:', error);
    }
});