import { useState, useEffect } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import '../styles/DeviceLayout.css'

function DeviceLayout({ children, backTo, waterLevel: waterLevelProp, lastUpdate: lastUpdateProp }) {
  const { deviceUserId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const [deviceName, setDeviceName] = useState('')
  const [isEditing, setIsEditing] = useState(false)
  const [editName, setEditName] = useState('')
  const [lastUpdate, setLastUpdate] = useState('')
  const [waterLevel, setWaterLevel] = useState(0)

  useEffect(() => {
    // Lấy thông tin device từ API
    fetchDeviceInfo()
  }, [deviceUserId])

  // Cập nhật waterLevel và lastUpdate từ props (từ WebSocket)
  useEffect(() => {
    if (waterLevelProp !== undefined && waterLevelProp !== null) {
      setWaterLevel(waterLevelProp)
    }
  }, [waterLevelProp])

  useEffect(() => {
    if (lastUpdateProp !== undefined && lastUpdateProp !== null && lastUpdateProp !== '') {
      setLastUpdate(lastUpdateProp)
    }
  }, [lastUpdateProp])

  const getCookie = (name) => {
    const value = `; ${document.cookie}`
    const parts = value.split(`; ${name}=`)
    if (parts.length === 2) return parts.pop().split(';').shift()
    return null
  }

  const fetchDeviceInfo = async () => {
    try {
      const apiBaseUrl = import.meta.env.VITE_BACKEND_BASE_URL || 'http://localhost:8080'
      const token = getCookie('token')
      
      const headers = {
        'Content-Type': 'application/json',
      }
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      // Fetch danh sách devices và tìm device có deviceUserId tương ứng
      const response = await fetch(`${apiBaseUrl}/api/devices`, {
        method: 'GET',
        headers,
        credentials: 'include',
      })
      
      if (response.ok) {
        const devices = await response.json()
        const device = devices.find(d => d.deviceUserId === deviceUserId)
        if (device && device.deviceName) {
          setDeviceName(device.deviceName)
          setEditName(device.deviceName)
        } else {
          setDeviceName('Thiết bị')
          setEditName('Thiết bị')
        }
      }
    } catch (err) {
      console.error('Fetch device info error:', err)
      setDeviceName('Thiết bị')
      setEditName('Thiết bị')
    }
  }

  const handleBack = () => {
    if (backTo === 'homepage') {
      navigate('/homepage')
    } else if (backTo === 'stats') {
      navigate(`/stats/${deviceUserId}`)
    }
  }

  const handleEditClick = () => {
    setIsEditing(true)
    setEditName(deviceName)
  }

  const handleSaveName = async () => {
    try {
      const apiBaseUrl = import.meta.env.VITE_BACKEND_BASE_URL || 'http://localhost:8080'
      const token = getCookie('token')
      
      const headers = {
        'Content-Type': 'application/json',
      }
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      const response = await fetch(
        `${apiBaseUrl}/api/devices/${deviceUserId}/name?deviceName=${encodeURIComponent(editName)}`,
        {
          method: 'PUT',
          headers,
          credentials: 'include',
        }
      )

      if (response.ok) {
        setDeviceName(editName)
        setIsEditing(false)
      } else {
        alert('Không thể cập nhật tên thiết bị')
      }
    } catch (err) {
      console.error('Update device name error:', err)
      alert('Có lỗi xảy ra khi cập nhật tên thiết bị')
    }
  }

  const handleCancelEdit = () => {
    setIsEditing(false)
    setEditName(deviceName)
  }

  return (
    <div className="device-layout">
      <div className="device-subheader">
        <div className="subheader-left">
          <button className="back-button" onClick={handleBack}>
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M19 12H5M5 12L12 19M5 12L12 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <div className="device-name-section">
            {isEditing ? (
              <div className="edit-name-container">
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="edit-name-input"
                  autoFocus
                />
                <button className="save-button" onClick={handleSaveName}>
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M20 6L9 17L4 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
                <button className="cancel-button" onClick={handleCancelEdit}>
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M18 6L6 18M6 6L18 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
              </div>
            ) : (
              <>
                <span className="device-label">Thiết bị:</span>
                <span className="device-name-text">{deviceName}</span>
                <button className="edit-button" onClick={handleEditClick}>
                  <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M11 4H4C3.46957 4 2.96086 4.21071 2.58579 4.58579C2.21071 4.96086 2 5.46957 2 6V20C2 20.5304 2.21071 21.0391 2.58579 21.4142C2.96086 21.7893 3.46957 22 4 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                    <path d="M18.5 2.5C18.8978 2.10218 19.4374 1.87868 20 1.87868C20.5626 1.87868 21.1022 2.10218 21.5 2.5C21.8978 2.89782 22.1213 3.43739 22.1213 4C22.1213 4.56261 21.8978 5.10218 21.5 5.5L12 15L8 16L9 12L18.5 2.5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
              </>
            )}
          </div>
        </div>
        
        <div className="subheader-center">
          <div className="water-level-section">
            <svg className="water-icon" viewBox="0 0 16 16" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
              <path fillRule="evenodd" d="M7.21.8C7.69.295 8 0 8 0q.164.544.371 1.038c.812 1.946 2.073 3.35 3.197 4.6C12.878 7.096 14 8.345 14 10a6 6 0 0 1-12 0C2 6.668 5.58 2.517 7.21.8m.413 1.021A31 31 0 0 0 5.794 3.99c-.726.95-1.436 2.008-1.96 3.07C3.304 8.133 3 9.138 3 10c0 0 2.5 1.5 5 .5s5-.5 5-.5c0-1.201-.796-2.157-2.181-3.7l-.03-.032C9.75 5.11 8.5 3.72 7.623 1.82z"/>
              <path fillRule="evenodd" d="M4.553 7.776c.82-1.641 1.717-2.753 2.093-3.13l.708.708c-.29.29-1.128 1.311-1.907 2.87z"/>
            </svg>
            <span className="water-percentage">{waterLevel}%</span>
          </div>
        </div>
        
        <div className="subheader-right">
          <div className="last-update-section">
            <p className="last-update-label">Cập nhật lần cuối</p>
            <p className="last-update-time">{lastUpdate}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default DeviceLayout

