import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ErrorPopup from '../components/ErrorPopup'
import '../styles/Login.css'

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showError, setShowError] = useState(false)
  const navigate = useNavigate()

  const setCookie = (name, value, days = 7) => {
    const expires = new Date()
    expires.setTime(expires.getTime() + days * 24 * 60 * 60 * 1000)
    document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/`
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const apiBaseUrl = import.meta.env.VITE_BACKEND_BASE_URL || 'http://localhost:8080'
      const response = await fetch(`${apiBaseUrl}/api/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
        }),
      })

      const data = await response.json()

      if (data.error) {
        setError(data.error)
        setShowError(true)
        setLoading(false)
        return
      }

      if (data.token && data.userInfo) {
        // Lưu token vào cookie
        setCookie('token', data.token)
        // Lưu userInfo vào localStorage
        localStorage.setItem('userInfo', JSON.stringify(data.userInfo))
        navigate('/homepage')
      } else {
        setError('Đăng nhập thất bại. Vui lòng thử lại.')
        setShowError(true)
        setLoading(false)
      }
    } catch (err) {
      setError('Có lỗi xảy ra. Vui lòng thử lại sau.')
      setShowError(true)
      setLoading(false)
      console.error('Login error:', err)
    }
  }

  return (
    <div className="login-container">
      <div className="login-header">
        <div className="app-logo">
          <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path fillRule="evenodd" clipRule="evenodd" d="M57.6605 32.6036C57.6488 32.6176 57.6372 32.6318 57.6257 32.6461L57.6261 32.6464L54.9 36.0432C53.8962 37.294 54.0964 39.1216 55.3471 40.1254L59.8765 43.7605C61.1272 44.7643 62.9549 44.5641 63.9587 43.3134L67.5937 38.784C68.5975 37.5333 68.3973 35.7056 67.1466 34.7018L62.6172 31.0667C61.3665 30.0629 59.5388 30.2631 58.535 31.5139L57.6605 32.6036Z" fill="#3A6F2A"/>
            <path fillRule="evenodd" clipRule="evenodd" d="M59.4572 21.0845L57.6397 23.3492L57.6399 23.3494C57.6399 23.3494 57.6399 23.3495 57.6399 23.3495L55.8223 25.6142C53.8147 28.1156 54.2151 31.771 56.7166 33.7786L65.7753 41.0487C68.2768 43.0563 71.9321 42.6559 73.9397 40.1544L75.7573 37.8898C75.7705 37.8733 75.7835 37.8569 75.7965 37.8403L77.5746 35.6248C78.5784 34.3741 78.3782 32.5464 77.1275 31.5426L63.5394 20.6374C62.2887 19.6336 60.461 19.8338 59.4572 21.0845Z" fill="#3A6F2A"/>
            <path d="M67.8714 17.595L66.366 19.4707L70.1174 22.4815L71.6228 20.6058L67.8714 17.595ZM73.4403 18.3411C74.2717 17.3052 74.1059 15.7914 73.07 14.96C72.034 14.1286 70.5203 14.2944 69.6889 15.3303L73.4403 18.3411ZM71.6228 20.6058L73.4403 18.3411L69.6889 15.3303L67.8714 17.595L71.6228 20.6058Z" fill="#3A6F2A"/>
            <path d="M75.0867 22.4045L73.5813 24.2802L77.3327 27.291L78.8381 25.4152L75.0867 22.4045ZM80.6556 23.1506C81.487 22.1146 81.3212 20.6009 80.2853 19.7695C79.2494 18.9381 77.7356 19.1039 76.9042 20.1398L80.6556 23.1506ZM78.8381 25.4152L80.6556 23.1506L76.9042 20.1398L75.0867 22.4045L78.8381 25.4152Z" fill="#3A6F2A"/>
            <path fillRule="evenodd" clipRule="evenodd" d="M49.6485 94.2993C60.2672 96.4387 71.7272 93.6113 80.2709 85.6779C88.8144 77.7447 92.4818 66.5256 91.134 55.7779C80.5153 53.6385 69.0554 56.4659 60.5117 64.3993C51.9682 72.3325 48.3007 83.5516 49.6485 94.2993Z" fill="#3A6F2A"/>
            <path fillRule="evenodd" clipRule="evenodd" d="M24.5723 54.3848C21.5326 63.1165 22.5956 73.1352 28.3143 81.2795C34.0329 89.4237 43.0953 93.8253 52.3403 93.9311C55.38 85.1993 54.3171 75.1807 48.5984 67.0364C42.8797 58.8921 33.8173 54.4906 24.5723 54.3848Z" fill="#3A6F2A"/>
            <path d="M52.1798 94.4283V100.984M52.1798 94.4283L53.3337 91.6425C58.1204 80.087 67.8115 71.2684 79.7661 67.5901M52.1798 94.4283L50.4523 89.4684C47.8672 82.0461 42.116 76.1574 34.7569 73.3977" stroke="#3A6F2A" strokeWidth="4.81016" strokeLinecap="round"/>
            <path d="M55.0839 46.5909C42.0167 65.4657 63.7952 55.3024 52.1801 88.6963" stroke="#3A6F2A" strokeWidth="4.81016" strokeLinecap="round"/>
          </svg>
        </div>
        <h1 className="app-name">SmartSprout</h1>
      </div>
      
      <div className="login-box">
        <h2 className="login-title">Đăng nhập</h2>
        <ErrorPopup
          show={showError}
          message={error}
          onClose={() => { setShowError(false); setError('') }}
        />
        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Nhập email của bạn"
              required
              disabled={loading}
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="password">Mật khẩu</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu của bạn"
              required
              disabled={loading}
            />
          </div>
          
          <button type="submit" className="login-button" disabled={loading}>
            {loading ? 'Đang xử lý...' : 'Đăng nhập'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default Login

