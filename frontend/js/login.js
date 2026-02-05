document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const nationalId = document.getElementById('nationalId').value;
    const password = document.getElementById('password').value;

    const messageDiv = document.getElementById('message');
    messageDiv.className = 'message';

    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ nationalId, password }),
        });

        const data = await response.json();

        if (data.success) {
            // ذخیره توکن در localStorage
            localStorage.setItem('token', data.data.token);
            localStorage.setItem('user', JSON.stringify(data.data.user));

            messageDiv.className = 'message success';
            messageDiv.textContent = 'ورود با موفقیت انجام شد. در حال انتقال...';

            // انتقال به داشبورد
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 1000);
        } else {
            messageDiv.className = 'message error';
            messageDiv.textContent = data.error;
        }
    } catch (error) {
        messageDiv.className = 'message error';
        messageDiv.textContent = 'خطا در اتصال به سرور';
        console.error('Login error:', error);
    }
});