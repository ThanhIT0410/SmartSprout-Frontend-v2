import { useState, useEffect } from 'react'
import { useParams } from 'react-router-dom'
import DeviceLayout from '../components/DeviceLayout'
import ErrorPopup from '../components/ErrorPopup'
import '../styles/Schedules.css'

function Schedules() {
  const { deviceUserId } = useParams()
  const [hour, setHour] = useState(12)
  const [minute, setMinute] = useState(0)
  const [mode, setMode] = useState('DAILY')
  const [intervalDays, setIntervalDays] = useState(1)
  const [selectedDays, setSelectedDays] = useState([])
  const [duration, setDuration] = useState(30)
  const [isSaving, setIsSaving] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)
  const [wateringPlans, setWateringPlans] = useState([])
  const [loading, setLoading] = useState(true)
  const [showError, setShowError] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const daysOfWeek = [
    { value: 'MONDAY', label: 'T2' },
    { value: 'TUESDAY', label: 'T3' },
    { value: 'WEDNESDAY', label: 'T4' },
    { value: 'THURSDAY', label: 'T5' },
    { value: 'FRIDAY', label: 'T6' },
    { value: 'SATURDAY', label: 'T7' },
    { value: 'SUNDAY', label: 'CN' }
  ]

  // Tự động ẩn success popup sau 3 giây
  useEffect(() => {
    if (showSuccess) {
      const timer = setTimeout(() => {
        setShowSuccess(false)
      }, 3000)
      return () => clearTimeout(timer)
    }
  }, [showSuccess])

  // Fetch danh sách lịch tưới
  useEffect(() => {
    if (deviceUserId) {
      fetchWateringPlans()
    }
  }, [deviceUserId])

  const getCookie = (name) => {
    const value = `; ${document.cookie}`
    const parts = value.split(`; ${name}=`)
    if (parts.length === 2) return parts.pop().split(';').shift()
    return null
  }

  const fetchWateringPlans = async () => {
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

      const response = await fetch(`${apiBaseUrl}/api/watering-plans?deviceUserId=${deviceUserId}`, {
        method: 'GET',
        headers,
        credentials: 'include',
      })

      if (response.ok) {
        const data = await response.json()
        setWateringPlans(data || [])
      }
    } catch (err) {
      console.error('Fetch watering plans error:', err)
    } finally {
      setLoading(false)
    }
  }

  const toggleDay = (dayValue) => {
    setSelectedDays(prev => {
      if (prev.includes(dayValue)) {
        return prev.filter(d => d !== dayValue)
      } else {
        return [...prev, dayValue]
      }
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!deviceUserId) return

    setIsSaving(true)
    try {
      const apiBaseUrl = import.meta.env.VITE_BACKEND_BASE_URL || 'http://localhost:8080'
      const getCookie = (name) => {
        const value = `; ${document.cookie}`
        const parts = value.split(`; ${name}=`)
        if (parts.length === 2) return parts.pop().split(';').shift()
        return null
      }
      const token = getCookie('token')
      
      const headers = {
        'Content-Type': 'application/json',
      }
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      // Format time as HH:mm
      const timeString = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`

      const requestBody = {
        deviceUserId: deviceUserId,
        time: timeString,
        mode: mode,
        isActive: true,
        duration: duration
      }

      // Add mode-specific fields
      if (mode === 'INTERVAL') {
        requestBody.intervalDays = intervalDays
      } else if (mode === 'WEEKLY') {
        requestBody.daysOfWeek = selectedDays
      }

      const response = await fetch(`${apiBaseUrl}/api/watering-plans`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify(requestBody)
      })

      if (response.ok) {
        setShowSuccess(true)
        // Reset form
        setHour(12)
        setMinute(0)
        setMode('DAILY')
        setIntervalDays(1)
        setSelectedDays([])
        setDuration(30)
        // Refresh danh sách lịch tưới
        fetchWateringPlans()
      } else {
        const data = await response.json().catch(() => ({}))
        const errorMsg = data.error || 'Có lỗi xảy ra. Vui lòng thử lại.'
        setErrorMessage(errorMsg)
        setShowError(true)
      }
    } catch (err) {
      console.error('Create watering plan error:', err)
      setErrorMessage('Có lỗi xảy ra. Vui lòng thử lại.')
      setShowError(true)
    } finally {
      setIsSaving(false)
    }
  }

  // Format thời gian từ LocalTime
  const formatTime = (timeString) => {
    if (!timeString) return ''
    const [hours, minutes] = timeString.split(':')
    return `${hours.padStart(2, '0')}:${minutes.padStart(2, '0')}`
  }

  // Format mode sang text tiếng Việt
  const formatMode = (mode, intervalDays, daysOfWeek) => {
    if (!mode) return ''
    const modeUpper = mode.toUpperCase()
    switch (modeUpper) {
      case 'DAILY':
        return 'Hàng ngày'
      case 'INTERVAL':
        return `Mỗi ${intervalDays || 1} ngày`
      case 'WEEKLY':
        if (!daysOfWeek || daysOfWeek.length === 0) return 'Chọn ngày trong tuần'
        const dayLabels = {
          'MONDAY': 'T2',
          'TUESDAY': 'T3',
          'WEDNESDAY': 'T4',
          'THURSDAY': 'T5',
          'FRIDAY': 'T6',
          'SATURDAY': 'T7',
          'SUNDAY': 'CN'
        }
        const sortedDays = daysOfWeek.map(day => dayLabels[day] || day).join(', ')
        return sortedDays
      default:
        return mode
    }
  }

  // Toggle isActive
  const handleToggleActive = async (planId, currentActive) => {
    try {
      const apiBaseUrl = import.meta.env.VITE_BACKEND_BASE_URL || 'http://localhost:8080'
      const token = getCookie('token')
      
      const headers = {
        'Content-Type': 'application/json',
      }
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }

      // Gửi giá trị isActive ngược lại với giá trị hiện tại
      const newActiveStatus = !currentActive

      const response = await fetch(`${apiBaseUrl}/api/watering-plans/${planId}?isActive=${newActiveStatus}`, {
        method: 'PUT',
        headers,
        credentials: 'include',
      })

      if (response.ok) {
        const data = await response.json().catch(() => ({}))
        if (data.error) {
          setErrorMessage(data.error)
          setShowError(true)
        } else {
          // Refresh danh sách
          fetchWateringPlans()
        }
      } else {
        const data = await response.json().catch(() => ({}))
        const errorMsg = data.error || 'Có lỗi xảy ra. Vui lòng thử lại.'
        setErrorMessage(errorMsg)
        setShowError(true)
      }
    } catch (err) {
      console.error('Toggle active error:', err)
      setErrorMessage('Có lỗi xảy ra. Vui lòng thử lại.')
      setShowError(true)
    }
  }

  // Xóa lịch tưới
  const handleDeletePlan = async (planId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa lịch tưới này?')) {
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

      const response = await fetch(`${apiBaseUrl}/api/watering-plans/${planId}`, {
        method: 'DELETE',
        headers,
        credentials: 'include',
      })

      if (response.ok) {
        const data = await response.json().catch(() => ({}))
        if (data.error) {
          setErrorMessage(data.error)
          setShowError(true)
        } else {
          // Refresh danh sách
          fetchWateringPlans()
        }
      } else {
        const data = await response.json().catch(() => ({}))
        const errorMsg = data.error || 'Có lỗi xảy ra. Vui lòng thử lại.'
        setErrorMessage(errorMsg)
        setShowError(true)
      }
    } catch (err) {
      console.error('Delete plan error:', err)
      setErrorMessage('Có lỗi xảy ra. Vui lòng thử lại.')
      setShowError(true)
    }
  }

  return (
    <>
      <DeviceLayout backTo="stats" />
      <ErrorPopup
        show={showError}
        message={errorMessage}
        onClose={() => { setShowError(false); setErrorMessage('') }}
      />
      {showSuccess && (
        <div className="success-popup">
          <div className="success-popup-content">
            <span className="success-icon">✓</span>
            <span className="success-message">Thêm lịch tưới mới thành công</span>
            <button className="success-close" onClick={() => setShowSuccess(false)}>×</button>
          </div>
        </div>
      )}
      <div className="schedules-content">
        <div className="schedules-list">
          <div className="schedules-list-header">
            <svg className="schedules-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
              <path d="M8 3.5a.5.5 0 0 0-1 0V9a.5.5 0 0 0 .252.434l3.5 2a.5.5 0 0 0 .496-.868L8 8.71z"/>
              <path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16m7-8A7 7 0 1 1 1 8a7 7 0 0 1 14 0"/>
            </svg>
            <h2 className="schedules-title">Lịch tưới cây</h2>
          </div>
          <div className="schedules-list-content">
            {loading ? (
              <div className="schedules-loading">Đang tải...</div>
            ) : wateringPlans.length === 0 ? (
              <div className="schedules-empty">Chưa có lịch tưới nào</div>
            ) : (
              wateringPlans.map((plan) => (
                <div key={plan.planId} className="schedule-item">
                  <div className="schedule-item-content">
                    <div className="schedule-time">{formatTime(plan.time)}</div>
                    <div className="schedule-info">
                      <span className="schedule-mode">{formatMode(plan.mode, plan.intervalDays, plan.daysOfWeek)}</span>
                      <span className="schedule-separator">|</span>
                      <span className="schedule-duration">{plan.duration} phút</span>
                    </div>
                  </div>
                  <div className="schedule-item-actions">
                    <label className="toggle-switch">
                      <input
                        type="checkbox"
                        checked={plan.isActive || false}
                        onChange={() => handleToggleActive(plan.planId, plan.isActive)}
                      />
                      <span className="toggle-slider"></span>
                    </label>
                    <button
                      className="schedule-delete-button"
                      onClick={() => handleDeletePlan(plan.planId)}
                      title="Xóa lịch tưới"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
                        <path d="M5.5 5.5A.5.5 0 0 1 6 6v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m2.5 0a.5.5 0 0 1 .5.5v6a.5.5 0 0 1-1 0V6a.5.5 0 0 1 .5-.5m3 .5a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0z"/>
                        <path d="M14.5 3a1 1 0 0 1-1 1H13v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V4h-.5a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1H6a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1h3.5a1 1 0 0 1 1 1zM4.118 4 4 4.059V13a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V4.059L11.882 4zM2.5 3V2h11v1z"/>
                      </svg>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
        <div className="new-schedule">
          <div className="new-schedule-header">
            <svg className="new-schedule-icon" xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
              <path d="M3.5 0a.5.5 0 0 1 .5.5V1h8V.5a.5.5 0 0 1 1 0V1h1a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2h1V.5a.5.5 0 0 1 .5-.5M1 4v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V4z"/>
            </svg>
            <h2 className="new-schedule-title">Thêm lịch tưới mới</h2>
          </div>
          <form className="new-schedule-form" onSubmit={handleSubmit}>
            {/* Thời gian */}
            <div className="form-section">
              <label className="form-label">Thời gian</label>
              <div className="time-inputs">
                <div className="time-input-group">
                  <label className="time-label">Giờ</label>
                  <input
                    type="number"
                    min="0"
                    max="23"
                    value={hour}
                    onChange={(e) => setHour(parseInt(e.target.value) || 0)}
                    className="time-input"
                    required
                  />
                </div>
                <span className="time-separator">:</span>
                <div className="time-input-group">
                  <label className="time-label">Phút</label>
                  <input
                    type="number"
                    min="0"
                    max="59"
                    value={minute}
                    onChange={(e) => setMinute(parseInt(e.target.value) || 0)}
                    className="time-input"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Chế độ */}
            <div className="form-section">
              <label className="form-label">Chế độ</label>
              <div className="mode-options">
                <label className="mode-option">
                  <input
                    type="radio"
                    name="mode"
                    value="DAILY"
                    checked={mode === 'DAILY'}
                    onChange={(e) => setMode(e.target.value)}
                  />
                  <span>Hàng ngày</span>
                </label>
                <label className="mode-option">
                  <input
                    type="radio"
                    name="mode"
                    value="INTERVAL"
                    checked={mode === 'INTERVAL'}
                    onChange={(e) => setMode(e.target.value)}
                  />
                  <span>Mỗi</span>
                  <input
                    type="number"
                    min="1"
                    value={intervalDays}
                    onChange={(e) => setIntervalDays(parseInt(e.target.value) || 1)}
                    className="interval-input"
                    disabled={mode !== 'INTERVAL'}
                    required={mode === 'INTERVAL'}
                  />
                  <span>ngày</span>
                </label>
                <label className="mode-option">
                  <input
                    type="radio"
                    name="mode"
                    value="WEEKLY"
                    checked={mode === 'WEEKLY'}
                    onChange={(e) => setMode(e.target.value)}
                  />
                  <span>Chọn ngày trong tuần</span>
                </label>
              </div>
              {mode === 'WEEKLY' && (
                <div className="days-selector">
                  {daysOfWeek.map(day => (
                    <button
                      key={day.value}
                      type="button"
                      className={`day-circle ${selectedDays.includes(day.value) ? 'selected' : ''}`}
                      onClick={() => toggleDay(day.value)}
                    >
                      {day.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Thời lượng bơm */}
            <div className="form-section">
              <label className="form-label">Thời lượng bơm</label>
              <div className="duration-control">
                <input
                  type="range"
                  min="1"
                  max="60"
                  value={duration}
                  onChange={(e) => setDuration(parseInt(e.target.value))}
                  className="duration-slider"
                />
                <div className="duration-value">{duration} phút</div>
              </div>
            </div>

            {/* Nút lưu */}
            <div className="form-actions">
              <button
                type="submit"
                className="save-button"
                disabled={isSaving || (mode === 'WEEKLY' && selectedDays.length === 0)}
              >
                {isSaving ? 'Đang lưu...' : 'Lưu lịch tưới'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}

export default Schedules
