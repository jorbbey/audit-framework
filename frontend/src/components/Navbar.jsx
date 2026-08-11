import { Box, Flex, Text, Badge, Button, HStack } from '@chakra-ui/react'
import { useAuth } from '../context/AuthContext'
import { useNavigate, useLocation } from 'react-router-dom'

const ROLE_PALETTE = {
  regular_user:    { bg: '#172554', fg: '#60a5fa', border: '#2563eb' },
  audit_officer:   { bg: '#2d1b10', fg: '#f59e0b', border: '#b45309' },
  senior_approver: { bg: '#2e104a', fg: '#c084fc', border: '#7e22ce' },
}

export default function Navbar({ unreadCount = 0 }) {
  const { user, logout } = useAuth()
  const navigate         = useNavigate()
  const location         = useLocation()

  const handleLogout = () => {
    logout()
    navigate('/')
  }

  const isActive = (path) => location.pathname === path

  const currentRoleConfig = user ? (ROLE_PALETTE[user.role] || { bg: '#1e293b', fg: '#a3b8cc', border: '#475569' }) : null

  return (
    <Box bg="#0d121a" px={8} py={4} borderBottom="1px solid" borderColor="#233041" shadow="md">
      <Flex justifyContent="space-between" alignItems="center">
        <HStack gap={6}>
          <Text 
            color="#ffffff" 
            fontWeight="900" 
            fontSize="sm" 
            letterSpacing="widest" 
            fontFamily="mono"
            cursor="pointer" 
            onClick={() => navigate(user?.role === 'regular_user' ? '/system' : '/dashboard')}
          >
            &gt;_ MILITARY AUDIT CORE (MAC)
          </Text>
          {user && user.role !== 'regular_user' && (
            <HStack gap={4} className="no-print">
              <Button
                variant="ghost"
                size="xs"
                color={isActive('/dashboard') ? '#00ff66' : '#a3b8cc'}
                fontWeight="800"
                fontFamily="mono"
                borderRadius="none"
                onClick={() => navigate('/dashboard')}
                _hover={{ color: '#00ff66', bg: 'rgba(0, 255, 102, 0.05)' }}
              >
                [ DASHBOARD ]
              </Button>
              <Button
                variant="ghost"
                size="xs"
                color={isActive('/approvals') ? '#00ff66' : '#a3b8cc'}
                fontWeight="800"
                fontFamily="mono"
                borderRadius="none"
                onClick={() => navigate('/approvals')}
                _hover={{ color: '#00ff66', bg: 'rgba(0, 255, 102, 0.05)' }}
              >
                [ APPROVALS ]
              </Button>
              {user.role === 'audit_officer' && (
                <Button
                  variant="ghost"
                  size="xs"
                  color={isActive('/participants') ? '#00ff66' : '#a3b8cc'}
                  fontWeight="800"
                  fontFamily="mono"
                  borderRadius="none"
                  onClick={() => navigate('/participants')}
                  _hover={{ color: '#00ff66', bg: 'rgba(0, 255, 102, 0.05)' }}
                >
                  [ PERSONNEL REGISTRY ]
                </Button>
              )}
            </HStack>
          )}
        </HStack>

        <HStack gap={4}>
          {unreadCount > 0 && (
            <Badge bg="#4a1d1d" color="#ef4444" border="1px solid #ef4444" borderRadius="none" px={2.5} py={0.5} fontSize="9px" fontWeight="900" fontFamily="mono">
              {unreadCount} SEV_1 ALERTS
            </Badge>
          )}
          {user && currentRoleConfig && (
            <Badge bg={currentRoleConfig.bg} color={currentRoleConfig.fg} border="1px solid" borderColor={currentRoleConfig.border} borderRadius="none" px={2.5} py={0.5} fontSize="9px" fontWeight="900" fontFamily="mono">
              {user.role.replace(/_/g, ' ').toUpperCase()}
            </Badge>
          )}
          {user && (
            <Text color="#a3b8cc" fontSize="xs" fontFamily="mono" fontWeight="700">{user.email}</Text>
          )}
          <Button
            size="xs"
            variant="outline"
            color="#ef4444"
            borderColor="#4a1d1d"
            borderRadius="none"
            fontFamily="mono"
            fontWeight="900"
            _hover={{ bg: '#2c1515', borderColor: '#ef4444' }}
            onClick={handleLogout}
            px={3}
            py={1.5}
            height="auto"
          >
            DISCONNECT
          </Button>
        </HStack>
      </Flex>
    </Box>
  )
}
