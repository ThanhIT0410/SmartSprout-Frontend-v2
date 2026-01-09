import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Login from './pages/Login'
import Homepage from './pages/Homepage'
import Stats from './pages/Stats'
import Schedules from './pages/Schedules'

function App() {
  // Kiểm tra xem đã đăng nhập chưa (có token trong cookie)
  const getCookie = (name) => {
    const value = `; ${document.cookie}`
    const parts = value.split(`; ${name}=`)
    if (parts.length === 2) return parts.pop().split(';').shift()
    return null
  }

  const isAuthenticated = () => {
    const token = getCookie('token')
    return !!token
  }

  // Protected Route component
  const ProtectedRoute = ({ children }) => {
    if (!isAuthenticated()) {
      return <Navigate to="/login" replace />
    }
    return children
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route
          path="/homepage"
          element={
            <ProtectedRoute>
              <Layout>
                <Homepage />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/stats/:deviceUserId"
          element={
            <ProtectedRoute>
              <Layout>
                <Stats />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/schedules/:deviceUserId"
          element={
            <ProtectedRoute>
              <Layout>
                <Schedules />
              </Layout>
            </ProtectedRoute>
          }
        />
        <Route 
          path="/" 
          element={
            isAuthenticated() ? (
              <Navigate to="/homepage" replace />
            ) : (
              <Navigate to="/login" replace />
            )
          } 
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
