import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import ErrorPopup from '../components/ErrorPopup'
import { subscribeToDeviceData } from '../services/websocketService'
import '../styles/Homepage.css'

function Homepage() {
  const [userInfo, setUserInfo] = useState(null)
  const [devices, setDevices] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showError, setShowError] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    // Lấy userInfo từ localStorage
    const savedUserInfo = localStorage.getItem('userInfo')
    if (savedUserInfo) {
      setUserInfo(JSON.parse(savedUserInfo))
    }

    // Gọi API để lấy danh sách devices
    fetchDevices()
  }, [])

  // Tự động ẩn notification sau 3 giây
  useEffect(() => {
    if (showSuccess) {
      const timer = setTimeout(() => {
        setShowSuccess(false)
      }, 3000)
      return () => clearTimeout(timer)
    }
  }, [showSuccess])

  const getCookie = (name) => {
    const value = `; ${document.cookie}`
    const parts = value.split(`; ${name}=`)
    if (parts.length === 2) return parts.pop().split(';').shift()
    return null
  }

  const fetchDevices = async () => {
    try {
      setLoading(true)
      const apiBaseUrl = import.meta.env.VITE_BACKEND_BASE_URL || 'http://localhost:8080'
      const token = getCookie('token')
      
      const headers = {
        'Content-Type': 'application/json',
      }
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      const response = await fetch(`${apiBaseUrl}/api/devices`, {
        method: 'GET',
        headers,
        credentials: 'include',
      })

      if (response.ok) {
        const data = await response.json()
        setDevices(data || [])
      } else {
        const errorData = await response.json().catch(() => ({}))
        const errorMsg = errorData.error || 'Không thể tải danh sách thiết bị'
        setError(errorMsg)
        setShowError(true)
      }
    } catch (err) {
      console.error('Fetch devices error:', err)
      setError('Có lỗi xảy ra khi tải danh sách thiết bị')
      setShowError(true)
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteDevice = async (deviceUserId, e) => {
    e.stopPropagation()
    
    // Xác nhận trước khi xóa
    const device = devices.find(d => d.deviceUserId === deviceUserId)
    const deviceName = device?.deviceName || 'thiết bị này'
    if (!window.confirm(`Bạn có chắc chắn muốn xóa "${deviceName}"?`)) {
      return
    }

    try {
      const apiBaseUrl = import.meta.env.VITE_BACKEND_BASE_URL || 'http://localhost:8080'
      const token = getCookie('token')
      
      const headers = {
        'Content-Type': 'application/json',
      }
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      const response = await fetch(`${apiBaseUrl}/api/devices/${deviceUserId}`, {
        method: 'DELETE',
        headers,
        credentials: 'include',
      })

      if (response.ok) {
        // Xóa thành công, hiển thị thông báo và refresh danh sách devices
        setSuccessMessage(`Xóa kết nối với thiết bị ${deviceName} thành công!`)
        setShowSuccess(true)
        await fetchDevices()
      } else {
        const data = await response.json().catch(() => ({}))
        const errorMsg = data.error || 'Không thể xóa thiết bị. Vui lòng thử lại.'
        setError(errorMsg)
        setShowError(true)
      }
    } catch (err) {
      console.error('Delete device error:', err)
      setError('Có lỗi xảy ra khi xóa thiết bị. Vui lòng thử lại sau.')
      setShowError(true)
    }
  }

  const handleDeviceClick = async (device) => {
    try {
      // Lưu deviceId vào sessionStorage để dùng trong Stats page
      if (device.deviceId) {
        sessionStorage.setItem(`deviceId_${device.deviceUserId}`, device.deviceId)
        // Subscribe vào WebSocket topic trước khi navigate
        await subscribeToDeviceData(device.deviceId, (data) => {
          // Callback sẽ được xử lý trong Stats page
          console.log('Device data received:', data)
        })
      }
      // Navigate đến trang stats
      navigate(`/stats/${device.deviceUserId}`)
    } catch (error) {
      console.error('Error subscribing to device data:', error)
      // Vẫn navigate ngay cả khi subscribe thất bại
      navigate(`/stats/${device.deviceUserId}`)
    }
  }

  // Tính màu dựa trên index để chia đều theo vòng cung hue
  const getDeviceColor = (index, total) => {
    if (total === 0) return { background: '#E1F0D5', text: '#333', icon: '#3A6F2A' }
    
    // Card đầu tiên luôn là đỏ (hue = 0), sau đó chia đều 360 độ hue cho các card còn lại
    const hue = index === 0 ? 0 : (index / total) * 360
    // Sử dụng saturation và lightness để có màu pastel đẹp
    const saturation = 70
    const lightness = 85
    
    return {
      background: `hsl(${hue}, ${saturation}%, ${lightness}%)`,
      text: '#333',
      icon: `hsl(${hue}, ${saturation}%, 40%)` // Icon đậm hơn một chút
    }
  }

  return (
    <div className="homepage-container">
      <ErrorPopup
        show={showError}
        message={error}
        onClose={() => { setShowError(false); setError('') }}
      />
      {showSuccess && (
        <div className="success-notification">
          <div className="success-icon">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
          <span className="success-message">{successMessage}</span>
        </div>
      )}
      <h1 className="greeting-text">
        Xin chào, {userInfo ? `${userInfo.firstName} ${userInfo.lastName}` : 'Người dùng'}!
      </h1>
      <p className="subtitle-text">Chọn một trong các thiết bị:</p>
      
      {loading ? (
        <div className="loading-container">
          <div className="loading-spinner"></div>
          <p>Đang tải thiết bị...</p>
        </div>
      ) : (
        <div className="devices-grid">
          {devices.map((device, index) => {
            const colors = getDeviceColor(index, devices.length)
  return (
              <div 
                key={device.deviceUserId} 
                className="device-card"
                style={{ backgroundColor: colors.background }}
                onClick={() => handleDeviceClick(device)}
              >
                <button 
                  className="delete-button"
                  onClick={(e) => handleDeleteDevice(device.deviceUserId, e)}
                  aria-label="Xóa thiết bị"
                >
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M3 6H5H21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M8 6V4C8 3.46957 8.21071 2.96086 8.58579 2.58579C8.96086 2.21071 9.46957 2 10 2H14C14.5304 2 15.0391 2.21071 15.4142 2.58579C15.7893 2.96086 16 3.46957 16 4V6M19 6V20C19 20.5304 18.7893 21.0391 18.4142 21.4142C18.0391 21.7893 17.5304 22 17 22H7C6.46957 22 5.96086 21.7893 5.58579 21.4142C5.21071 21.0391 5 20.5304 5 20V6H19Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M10 11V17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M14 11V17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
                <div className="device-icon" style={{ color: colors.icon }}>
                  <svg viewBox="0 0 512 512" fill="white" xmlns="http://www.w3.org/2000/svg">
                    <path d="M389.212,345.155c-8.41-0.022-20.264-0.099-28.359,0.115c-16.769-35.403-50.111-60.158-88.446-65.783v-45.802    c30.67-0.559,92.052-8.548,141.9-58.396c67.902-67.913,58.174-155.99,57.717-159.767c-0.903-7.663-6.945-13.702-14.609-14.614    c-3.793-0.441-93.272-11.402-161.163,56.51c-17.35,17.35-29.585,36.089-38.248,54.448C230.12,46.069,164.755,0,88.755,0H55.364    c-9.217,0-16.696,7.473-16.696,16.696v33.391c0,101.266,82.391,183.6,183.652,183.6h16.696v45.784    c-38.31,5.592-71.729,30.221-88.533,65.573h-28.403c-75.206,0-116.804,66.337-116.804,112.19c0,31.97,19.02,54.766,50.022,54.766    h400.696c31.717,0,50.728-22.798,50.728-54.37C506.723,411.614,464.875,345.155,389.212,345.155z M319.862,81.026    c41.609-41.603,94.467-46.837,119.392-47.348c-0.511,24.951-6.968,76.397-48.554,118c-29.95,29.943-65.678,41.633-92.671,46.05    l69.663-69.664c6.521-6.516,6.521-17.092,0-23.609c-6.521-6.521-17.087-6.521-23.609,0l-70.649,70.649    C277.603,148.073,289.168,111.722,319.862,81.026z M167.343,104.457c-6.521-6.521-17.087-6.521-23.609,0    c-6.521,6.516-6.521,17.092,0,23.609l71.308,71.308C135.573,195.573,72.06,130.483,72.06,50.087V33.391h16.696    c80.4,0,146.055,62.945,149.891,142.371L167.343,104.457z"/>
                  </svg>
                </div>
                <p className="device-name" title={device.deviceName} style={{ color: colors.text }}>
                  {device.deviceName}
                </p>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default Homepage
