import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { toast } from 'sonner'
import { api } from '../services/api'
import {
  Box, Button, Field, Heading, Input, Text, VStack,
  Stack, NativeSelect, Badge, HStack
} from '@chakra-ui/react'

export default function Signup() {
  const [form, setForm]       = useState({ email: '', password: '', role: 'regular_user' })
  const [loading, setLoading] = useState(false)
  const navigate              = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post('/auth/signup', form)
      toast.success('REGISTRATION SEQUENCED // OPERATOR PROFILE ESTABLISHED')
      navigate('/')
    } catch (err) {
      toast.error(`[ENROLLMENT_REJECTED] ${err.message}`)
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
                REGISTRATION PORTAL
              </Badge>
              <Text color="#4f6a8a" fontSize="10px" fontFamily="mono" fontWeight="700">
                SYS_LOC: PORT_3000
              </Text>
            </HStack>
            
            <Heading size="md" color="#ffffff" fontWeight="900" letterSpacing="wider" fontFamily="mono" mt={2} textAlign="left" w="full">
              ENROLL SECURE KEY
            </Heading>
            <Text color="#a3b8cc" fontSize="2xs" fontFamily="mono" textAlign="left" w="full" letterSpacing="wide">
              PROVISION NEW CRYPTOGRAPHIC PERSONNEL PROFILE
            </Text>
          </VStack>

          <Stack as="form" onSubmit={handleSubmit} w="full" gap={4}>
            <Field.Root required>
              <Field.Label fontWeight="800" color="#a3b8cc" fontSize="10px" textTransform="uppercase" letterSpacing="widest" mb={1.5} fontFamily="mono">
                MILITARY MAIL ADDRESS / ID
              </Field.Label>
              <Input
                type="email"
                value={form.email}
                onChange={e => setForm({ ...form, email: e.target.value })}
                placeholder="officer@defense.mil"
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
                CRYPTOGRAPHIC CRYPTO PASSWORD
              </Field.Label>
              <Input
                type="password"
                value={form.password}
                onChange={e => setForm({ ...form, password: e.target.value })}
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

            <Field.Root>
              <Field.Label fontWeight="800" color="#a3b8cc" fontSize="10px" textTransform="uppercase" letterSpacing="widest" mb={1.5} fontFamily="mono">
                SECURITY CLEARED ROLE
              </Field.Label>
              <NativeSelect.Root size="sm">
                <NativeSelect.Field
                  value={form.role}
                  onChange={e => setForm({ ...form, role: e.target.value })}
                  borderRadius="none"
                  borderColor="#233041"
                  bg="#080b10"
                  color="#ffffff"
                  fontSize="xs"
                  fontFamily="mono"
                  _focus={{ borderColor: '#00ff66' }}
                >
                  <option value="regular_user" style={{ background: '#0d121a', color: '#ffffff' }}>Regular User (Simulation Operator)</option>
                  <option value="audit_officer" style={{ background: '#0d121a', color: '#ffffff' }}>Audit Officer</option>
                  <option value="senior_approver" style={{ background: '#0d121a', color: '#ffffff' }}>Senior Approver</option>
                </NativeSelect.Field>
                <NativeSelect.Indicator />
              </NativeSelect.Root>
            </Field.Root>

            <Button
              type="submit"
              bg="#00ff66"
              color="#070a0e"
              size="md"
              w="full"
              loading={loading}
              loadingText="PROVISIONING CORES..."
              mt={3}
              borderRadius="none"
              fontWeight="900"
              fontSize="xs"
              letterSpacing="widest"
              _hover={{ bg: '#00cc52' }}
              fontFamily="mono"
            >
              INITIALIZE REGISTER ENROLLMENT
            </Button>
          </Stack>

          <Text fontSize="2xs" color="#547192" fontFamily="mono" textAlign="center" mt={2}>
            Already verified in tactical registry?{' '}
            <Link to="/" style={{ color: '#00ff66', fontWeight: 700, textDecoration: 'underline' }}>
              Access Portal
            </Link>
          </Text>
        </VStack>
      </Box>
    </Box>
  )
}