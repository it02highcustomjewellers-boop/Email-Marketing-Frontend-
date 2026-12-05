import { Suspense } from 'react'
import { RouterProvider } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { PermissionProvider } from './context/PermissionContext'
import { SidebarProvider } from './context/SidebarContext'
import { ToastProvider } from './context/ToastContext'
import { router } from './router'

function App() {
  return (
    <AuthProvider>
      <PermissionProvider>
        <ToastProvider>
          <SidebarProvider>
            <Suspense fallback={<div className="app-loading">Loading…</div>}>
              <RouterProvider router={router} />
            </Suspense>
          </SidebarProvider>
        </ToastProvider>
      </PermissionProvider>
    </AuthProvider>
  )
}

export default App
