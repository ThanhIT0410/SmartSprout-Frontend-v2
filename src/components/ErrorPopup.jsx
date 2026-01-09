import { useEffect } from 'react'
import '../styles/ErrorPopup.css'

function ErrorPopup({ show, message, onClose }) {
  useEffect(() => {
    if (show) {
      const timer = setTimeout(() => {
        onClose()
      }, 5000)
      return () => clearTimeout(timer)
    }
  }, [show, onClose])

  if (!show) return null

  return (
    <div className="error-popup">
      <div className="error-popup-content">
        <span className="error-icon">⚠️</span>
        <span className="error-message">{message}</span>
        <button className="error-close" onClick={onClose}>×</button>
      </div>
    </div>
  )
}

export default ErrorPopup

