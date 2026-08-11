import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { toast } from 'sonner'
import { useAuth } from '../context/AuthContext'
import { api } from '../services/api'
import {
  Box, Button, Field, Heading, Input, Text, VStack, Stack, Badge, HStack
} from '@chakra-ui/react'

export default function Login() {
  const [email, setEmail]       = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading]   = useState(false)
  const { login }               = useAuth()
  const navigate                = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const data = await api.post('/auth/login', { email, password })
      login(data.user, data.token)
      toast.success('DECRYPTION SEQUENCE SUCCESSFUL // USER VERIFIED')
      const role = data.user.role
      navigate(role === 'regular_user' ? '/system' : '/dashboard')
    } catch (err) {
      toast.error(`[AUTH_FAILURE] ${err.message || 'AUTHENTICATION REJECTED'}`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box 
      minH="100vh" 
      bg="#070a0e" 
      display="flex" 
      alignItems="center" 
      justifyContent="center" 
      px={4}
      position="relative"
      backgroundImage="radial-gradient(circle at 50% 50%, #0d1520 0%, #070a0e 100%)"
    >
      {/* Tactical Corner Overlays */}
      <Box position="absolute" top="24px" left="24px" borderTop="2px solid #00ff66" borderLeft="2px solid #00ff66" w="18px" h="18px" />
      <Box position="absolute" top="24px" right="24px" borderTop="2px solid #00ff66" borderRight="2px solid #00ff66" w="18px" h="18px" />
      <Box position="absolute" bottom="24px" left="24px" borderBottom="2px solid #00ff66" borderLeft="2px solid #00ff66" w="18px" h="18px" />
      <Box position="absolute" bottom="24px" right="24px" borderBottom="2px solid #00ff66" borderRight="2px solid #00ff66" w="18px" h="18px" />

      <Box 
        bg="#0d121a" 
        border="1px solid" 
        borderColor="#233041" 
        p={8} 
        w="full" 
        maxW="420px" 
        shadow="0 0 32px rgba(0, 229, 255, 0.08)"
      >
        <VStack gap={6}>
          <VStack gap={2} textAlign="center" w="full">
            <HStack justifyContent="space-between" w="full" borderBottom="1px solid" borderColor="#1e293b" pb={3}>
              <Badge bg="#12251a" color="#00ff66" border="1px solid #00ff66" borderRadius="none" fontSize="2xs" fontWeight="900" px={2} py={0.5}>
                SECURE TERMINAL
              </Badge>
              <Text color="#4f6a8a" fontSize="10px" fontFamily="mono" fontWeight="700">
                SYS_LOC: PORT_3000
              </Text>
            </HStack>
            
            <Heading size="md" color="#ffffff" fontWeight="900" letterSpacing="wider" fontFamily="mono" mt={2} textAlign="left" w="full">
              MILITARY AUDIT CORE (MAC)
            </Heading>
            <Text color="#a3b8cc" fontSize="2xs" fontFamily="mono" textAlign="left" w="full" letterSpacing="wide">
              SECURITY ACCESS PROTOCOL // CRYPTOGRAPHIC LOG-IN
            </Text>
          </VStack>

          <Stack as="form" onSubmit={handleSubmit} w="full" gap={4}>
            <Field.Root required>
              <Field.Label fontWeight="800" color="#a3b8cc" fontSize="10px" textTransform="uppercase" letterSpacing="widest" mb={1.5} fontFamily="mono">
                OPERATOR CREDENTIAL ID
              </Field.Label>
              <Input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="operator@defense.mil"
                size="md"
                borderRadius="none"
                bg="#080b10"
                color="#ffffff"
                borderColor="#233041"
                _focus={{ borderColor: '#00ff66', boxShadow: 'none' }}
                fontFamily="mono"
                fontSize="xs"
              />
            </Field.Root>

            <Field.Root required>
              <Field.Label fontWeight="800" color="#a3b8cc" fontSize="10px" textTransform="uppercase" letterSpacing="widest" mb={1.5} fontFamily="mono">
                CRYPTOGRAPHIC SECRET KEY
              </Field.Label>
              <Input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••••••"
                size="md"
                borderRadius="none"
                bg="#080b10"
                color="#ffffff"
                borderColor="#233041"
                _focus={{ borderColor: '#00ff66', boxShadow: 'none' }}
                fontFamily="mono"
                fontSize="xs"
              />
            </Field.Root>

            <Button
              type="submit"
              bg="#00ff66"
              color="#070a0e"
              size="md"
              w="full"
              loading={loading}
              loadingText="DECRYPTING SEQUENCE..."
              mt={3}
              borderRadius="none"
              fontWeight="900"
              fontSize="xs"
              letterSpacing="widest"
              _hover={{ bg: '#00cc52' }}
              fontFamily="mono"
            >
              INITIATE AUTHENTICATION
            </Button>
          </Stack>

          <Text fontSize="2xs" color="#547192" fontFamily="mono" textAlign="center" mt={2}>
            Operator not enrolled in system?{' '}
            <Link to="/signup" style={{ color: '#00ff66', fontWeight: 700, textDecoration: 'underline' }}>
              Request Terminal Profile
            </Link>
          </Text>
        </VStack>
      </Box>
    </Box>
  )
}