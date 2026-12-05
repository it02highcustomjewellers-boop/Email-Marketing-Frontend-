import { render, screen, fireEvent } from '@testing-library/react'
import { test, expect, vi } from 'vitest'
import { AuthContext } from '../../../context/AuthContext'
import { PermissionContext } from '../../../context/PermissionContext'
import { ToastProvider } from '../../../context/ToastContext'
import { UsersPage } from './UsersPage'

vi.mock('../../../api/users.api', () => ({ usersApi: { list: vi.fn().mockResolvedValue({ currentUserId: 'viewer', currentUserRole: 'Sub Admin', data: [{ _id: 'member', firstName: 'Test', lastName: 'Member', email: 'member@example.com', role: 'Employee', appRights: { dashboard: true }, accessRights: { viewDashboard: true, viewLeads: true }, isActive: true }] }) } }))

test('shows rights counts even when the viewer cannot edit them', async () => {
  render(<AuthContext.Provider value={{ user: {}, updateUser: vi.fn() }}><PermissionContext.Provider value={{ can: () => false }}><ToastProvider><UsersPage /></ToastProvider></PermissionContext.Provider></AuthContext.Provider>)
  expect(await screen.findByText('1 modules')).toBeInTheDocument()
  expect(screen.getByText('2 rights')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '1 modules' }))
  expect(screen.getByRole('dialog', { name: 'Application Rights' })).toBeInTheDocument()
  expect(screen.getByText(/View only/)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Save Rights' })).not.toBeInTheDocument()
})
