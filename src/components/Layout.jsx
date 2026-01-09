import { useState, useEffect, useRef } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import '../styles/Layout.css'

function Layout({ children }) {
  const [userInfo, setUserInfo] = useState(null)
  const [showDropdown, setShowDropdown] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const dropdownRef = useRef(null)

  useEffect(() => {
    // Lấy userInfo từ localStorage
    const savedUserInfo = localStorage.getItem('userInfo')
    if (savedUserInfo) {
      setUserInfo(JSON.parse(savedUserInfo))
    }
  }, [])

  // Đóng dropdown khi click ra ngoài
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false)
      }
    }

    if (showDropdown) {
      document.addEventListener('mousedown', handleClickOutside)
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [showDropdown])

  const getCookie = (name) => {
    const value = `; ${document.cookie}`
    const parts = value.split(`; ${name}=`)
    if (parts.length === 2) return parts.pop().split(';').shift()
    return null
  }

  const handleLogout = async () => {
    try {
      const apiBaseUrl = import.meta.env.VITE_BACKEND_BASE_URL || 'http://localhost:8080'
      const token = getCookie('token')
      
      const headers = {
        'Content-Type': 'application/json',
      }
      
      // Thêm token vào header nếu có
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      const response = await fetch(`${apiBaseUrl}/api/auth/logout`, {
        method: 'POST',
        headers,
        credentials: 'include',
      })

      if (response.ok) {
        // Xóa token và userInfo
        document.cookie = 'token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;'
        localStorage.removeItem('userInfo')
        navigate('/login')
      } else {
        // Vẫn logout nếu response không OK
        document.cookie = 'token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;'
        localStorage.removeItem('userInfo')
        navigate('/login')
      }
    } catch (err) {
      console.error('Logout error:', err)
      // Vẫn redirect về login nếu có lỗi
      document.cookie = 'token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;'
      localStorage.removeItem('userInfo')
      navigate('/login')
    }
  }

  const handleHomeClick = () => {
    navigate('/homepage')
    setShowDropdown(false)
  }

  // Kiểm tra xem có phải route device không (stats hoặc schedules)
  const isDeviceRoute = location.pathname.includes('/stats/') || location.pathname.includes('/schedules/')

  return (
    <div className="layout-container">
      <header className="app-header">
        <div className="header-left">
          <div className="app-logo-small">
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
        </div>
        <div className="header-right" ref={dropdownRef}>
          <div className="user-icon-container" onClick={() => setShowDropdown(!showDropdown)}>
            <svg className="user-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 12C14.7614 12 17 9.76142 17 7C17 4.23858 14.7614 2 12 2C9.23858 2 7 4.23858 7 7C7 9.76142 9.23858 12 12 12Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M20.59 22C20.59 18.13 16.74 15 12 15C7.26 15 3.41 18.13 3.41 22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          {showDropdown && (
            <div className="user-dropdown">
              {userInfo && (
                <div className="dropdown-user-name">
                  {userInfo.firstName} {userInfo.lastName}
                </div>
              )}
              <button className="dropdown-item" onClick={handleHomeClick}>
                Trang chủ
              </button>
              <button className="dropdown-item" onClick={handleLogout}>
                Đăng xuất
              </button>
            </div>
          )}
        </div>
      </header>
      {isDeviceRoute ? (
        <>
          {children}
        </>
      ) : (
      <main className="main-content">
        {children}
      </main>
      )}
    </div>
  )
}

export default Layout

