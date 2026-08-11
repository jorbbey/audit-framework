import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { api } from '../services/api'
import Navbar from '../components/Navbar'
import {
  Box, Button, Card, Heading, Text, VStack,
  Badge, Field, Input, NativeSelect, Table, Grid
} from '@chakra-ui/react'

const ROLE_PALETTE = {
  regular_user:    { bg: '#172554', fg: '#60a5fa', border: '#2563eb' },
  audit_officer:   { bg: '#2d1b10', fg: '#f59e0b', border: '#b45309' },
  senior_approver: { bg: '#2e104a', fg: '#c084fc', border: '#7e22ce' },
}

export default function ParticipantManager() {
  const [participants, setParticipants] = useState([])
  const [loading, setLoading]           = useState(false)
  const [form, setForm] = useState({
    user_id:          '',
    role:             'regular_user',
    ethereum_address: '',
  })

  const fetchParticipants = async () => {
    try {
      const data = await api.get('/participants')
      setParticipants(data)
    } catch (err) {
      toast.error(err.message)
    }
  }

  useEffect(() => { fetchParticipants() }, [])

  const handleRegister = async (e) => {
    e.preventDefault()
    if (!form.user_id || !form.ethereum_address) {
      toast.error('Please fill in all fields')
      return
    }
    setLoading(true)
    try {
      await api.post('/participants/register', form)
      toast.success('Participant registered on-chain successfully')
      setForm({ user_id: '', role: 'regular_user', ethereum_address: '' })
      fetchParticipants()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Box minH="100vh" bg="#070a0e" position="relative" backgroundImage="radial-gradient(circle at 50% 5%, #0c1524 0%, #070a0e 100%)">
      <Navbar />
      <Box p={8} maxW="1200px" mx="auto">
        <VStack gap={1.5} alignItems="flex-start" mb={8} borderBottom="1px solid" borderColor="#1e293b" pb={5}>
          <Heading size="xl" color="#ffffff" fontWeight="900" letterSpacing="wider" fontFamily="mono">
            PARTICIPANT REGISTRY TERMINAL
          </Heading>
          <Text color="#a3b8cc" fontSize="xs" fontWeight="500" fontFamily="mono">
            OPERATIONAL SECURITY // REGISTER DELEGATED CRYPTOGRAPHIC ROLES TO ENFORCE ON-CHAIN VERIFICATION POLICIES
          </Text>
        </VStack>

        <Grid templateColumns={{ base: '1fr', lg: '380px 1fr' }} gap={8} alignItems="flex-start">
          {/* Registration Form */}
          <Card.Root border="1px solid" borderColor="#233041" borderRadius="none" bg="#0d121a" overflow="hidden">
            <Box bg="#121a24" py={3} px={4} borderBottom="1px solid" borderColor="#233041">
              <Heading size="xs" color="#ffffff" fontWeight="900" letterSpacing="wider" fontFamily="mono" textTransform="uppercase">
                &gt;_ INITIALIZE OPERATOR ID
              </Heading>
            </Box>
            <Card.Body p={5}>
              <VStack as="form" onSubmit={handleRegister} gap={4} alignItems="stretch">
                <Field.Root required>
                  <Field.Label fontWeight="800" color="#a3b8cc" fontSize="10px" textTransform="uppercase" letterSpacing="wider" fontFamily="mono" mb={1.5}>
                    USER UUID (SYSTEM AUTHENTICATION ID)
                  </Field.Label>
                  <Input
                    placeholder="Paste user UUID from system auth"
                    value={form.user_id}
                    onChange={e => setForm({ ...form, user_id: e.target.value })}
                    fontFamily="mono"
                    fontSize="xs"
                    borderRadius="none"
                    bg="#080b10"
                    color="#ffffff"
                    borderColor="#233041"
                    _focus={{ borderColor: '#00ff66', boxShadow: 'none' }}
                  />
                  <Field.HelperText fontSize="10px" color="#547192" fontFamily="mono" mt={1}>
                    SUPABASE IDENTITY REFERENCE IDENTIFIER
                  </Field.HelperText>
                </Field.Root>

                <Field.Root required>
                  <Field.Label fontWeight="800" color="#a3b8cc" fontSize="10px" textTransform="uppercase" letterSpacing="wider" fontFamily="mono" mb={1.5}>
                    ETHEREUM WALLET PUBLIC KEY
                  </Field.Label>
                  <Input
                    placeholder="0x..."
                    value={form.ethereum_address}
                    onChange={e => setForm({ ...form, ethereum_address: e.target.value })}
                    fontFamily="mono"
                    fontSize="xs"
                    borderRadius="none"
                    bg="#080b10"
                    color="#ffffff"
                    borderColor="#233041"
                    _focus={{ borderColor: '#00ff66', boxShadow: 'none' }}
                  />
                  <Field.HelperText fontSize="10px" color="#547192" fontFamily="mono" mt={1}>
                    ALLOCATED CRYPTOGRAPHIC PRIVATE REPOSITORY TARGET ADDRESS
                  </Field.HelperText>
                </Field.Root>

                <Field.Root>
                  <Field.Label fontWeight="800" color="#a3b8cc" fontSize="10px" textTransform="uppercase" letterSpacing="wider" fontFamily="mono" mb={1.5}>
                    SECURITY AUTHORIZATION LEVEL
                  </Field.Label>
                  <NativeSelect.Root size="sm">
                    <NativeSelect.Field
                      value={form.role}
                      onChange={e => setForm({ ...form, role: e.target.value })}
                      borderRadius="none"
                      bg="#080b10"
                      color="#ffffff"
                      borderColor="#233041"
                      fontSize="xs"
                      fontFamily="mono"
                      _focus={{ borderColor: '#00ff66', boxShadow: 'none' }}
                    >
                      <option value="regular_user" style={{ background: '#0d121a', color: '#ffffff' }}>REGULAR USER (SIMULATION OPERATOR)</option>
                      <option value="audit_officer" style={{ background: '#0d121a', color: '#ffffff' }}>AUDIT OFFICER</option>
                      <option value="senior_approver" style={{ background: '#0d121a', color: '#ffffff' }}>SENIOR APPROVER</option>
                    </NativeSelect.Field>
                    <NativeSelect.Indicator />
                  </NativeSelect.Root>
                </Field.Root>

                <Button
                  type="submit"
                  bg="#00ff66"
                  color="#070a0e"
                  size="sm"
                  borderRadius="none"
                  loading={loading}
                  loadingText="ANCHORING ID..."
                  fontWeight="900"
                  fontFamily="mono"
                  fontSize="xs"
                  _hover={{ bg: '#00cc52' }}
                  mt={2}
                >
                  ANCHOR ID ON-CHAIN
                </Button>
              </VStack>
            </Card.Body>
          </Card.Root>

          {/* Participants Table */}
          <Card.Root border="1px solid" borderColor="#233041" borderRadius="none" bg="#0d121a" overflow="hidden">
            <Box bg="#121a24" py={3} px={4} borderBottom="1px solid" borderColor="#233041">
              <Heading size="xs" color="#ffffff" fontWeight="900" letterSpacing="wider" fontFamily="mono" textTransform="uppercase">
                Authorized Ledger Personnel
              </Heading>
            </Box>
            <Card.Body p={4}>
              {participants.length === 0 ? (
                <Text color="#547192" textAlign="center" py={8} fontSize="xs" fontFamily="mono">
                  NO PERSONNEL REGISTERED ON COMMAND REGISTRY
                </Text>
              ) : (
                <Box overflowX="auto">
                  <Table.Root size="sm" variant="line" border="1px solid" borderColor="#1e293b">
                    <Table.Header bg="#121a24">
                      <Table.Row borderBottom="1px solid" borderColor="#233041">
                        <Table.ColumnHeader color="#a3b8cc" fontWeight="800" fontSize="10px" textTransform="uppercase" fontFamily="mono" py={3}>Email Address</Table.ColumnHeader>
                        <Table.ColumnHeader color="#a3b8cc" fontWeight="800" fontSize="10px" textTransform="uppercase" fontFamily="mono" py={3}>Ledger Role</Table.ColumnHeader>
                        <Table.ColumnHeader color="#a3b8cc" fontWeight="800" fontSize="10px" textTransform="uppercase" fontFamily="mono" py={3}>On-Chain Address</Table.ColumnHeader>
                      </Table.Row>
                    </Table.Header>
                    <Table.Body>
                      {participants.map(p => {
                        const palette = ROLE_PALETTE[p.role] || { bg: '#1e293b', fg: '#a3b8cc', border: '#475569' }
                        return (
                          <Table.Row key={p.id} borderBottom="1px solid" borderColor="#1e293b" _hover={{ bg: '#121a24' }}>
                            <Table.Cell fontSize="xs" fontWeight="700" color="#ffffff" fontFamily="mono" py={3}>{p.email}</Table.Cell>
                            <Table.Cell py={3}>
                              <Badge
                                bg={palette.bg}
                                color={palette.fg}
                                border="1px solid"
                                borderColor={palette.border}
                                borderRadius="none"
                                fontSize="9px"
                                fontWeight="900"
                                fontFamily="mono"
                                px={2}
                                py={0.5}
                              >
                                {p.role?.replace(/_/g, ' ').toUpperCase()}
                              </Badge>
                            </Table.Cell>
                            <Table.Cell fontFamily="mono" fontSize="10px" color="#00e5ff" py={3}>
                              {p.ethereum_address || '—'}
                            </Table.Cell>
                          </Table.Row>
                        )
                      })}
                    </Table.Body>
                  </Table.Root>
                </Box>
              )}
            </Card.Body>
          </Card.Root>
        </Grid>
      </Box>
    </Box>
  )
}