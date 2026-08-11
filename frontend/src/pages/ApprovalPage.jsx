import { useState, useEffect } from 'react'
import { toast } from 'sonner'
import { api } from '../services/api'
import Navbar from '../components/Navbar'
import {
  Box, Button, Card, Heading, Text, VStack,
  HStack, Badge, Field, Input, Grid
} from '@chakra-ui/react'

export default function ApprovalPage() {
  const [consents, setConsents]   = useState([])
  const [privateKey, setPrivKey]  = useState('')
  const [loading, setLoading]     = useState(false)

  const fetchConsents = async () => {
    try {
      const data = await api.get('/consent')
      setConsents(data.filter(c => c.status === 'pending'))
    } catch (err) {
      toast.error(err.message)
    }
  }

  useEffect(() => { fetchConsents() }, [])

  const handleVote = async (consentId, approve) => {
    if (!privateKey.trim()) {
      toast.error('Please enter your Ethereum private key to vote on-chain')
      return
    }
    setLoading(true)
    try {
      const res = await api.post('/consent/vote', {
        consent_request_id: consentId,
        approve,
        private_key: privateKey,
      })
      toast.success(`Vote cast. New status: ${res.status}`)
      fetchConsents()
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
            CONSENSUS APPROVAL TERMINAL
          </Heading>
          <Text color="#a3b8cc" fontSize="xs" fontWeight="500" fontFamily="mono">
            OPERATIONAL CLEARANCE: SENIOR APPROVER // MINIMUM CONSENSUS THRESHOLD: 80% FOR CRYPTOGRAPHIC EXECUTION
          </Text>
        </VStack>

        <Card.Root mb={8} border="1px solid" borderColor="#c084fc" borderRadius="none" bg="#15111c" shadow="0 0 16px rgba(192, 132, 252, 0.05)" overflow="hidden">
          <Box bg="#25152c" py={3} px={4} borderBottom="1px solid" borderColor="#c084fc">
            <Heading size="xs" color="#c084fc" fontWeight="900" letterSpacing="widest" fontFamily="mono" textTransform="uppercase">
              &gt;_ CRYPTOGRAPHIC SIGNATURE ENGINE
            </Heading>
          </Box>
          <Card.Body p={5}>
            <Field.Root>
              <Field.Label fontSize="10px" fontWeight="800" color="#a3b8cc" textTransform="uppercase" letterSpacing="widest" mb={1.5} fontFamily="mono">
                OPERATOR ETHEREUM PRIVATE KEY (FOR ON-CHAIN CONSENSUS VOTE)
              </Field.Label>
              <Input
                type="password"
                placeholder="0x..."
                value={privateKey}
                onChange={e => setPrivKey(e.target.value)}
                fontFamily="mono"
                fontSize="xs"
                borderRadius="none"
                bg="#080b10"
                color="#ffffff"
                borderColor="#3c244c"
                _focus={{ borderColor: '#c084fc', boxShadow: 'none' }}
              />
              <Field.HelperText fontSize="10px" color="#547192" mt={1.5} fontFamily="mono">
                SECURE KEY DERIVED FROM LOCAL GANACHE TESTBED COMPLIANCE FOR THE LEDGER SMART CONTRACT
              </Field.HelperText>
            </Field.Root>
          </Card.Body>
        </Card.Root>

        {consents.length === 0 && (
          <Box py={16} textAlign="center" border="1px dashed" borderColor="#233041" bg="#0d121a">
            <Text color="#547192" fontWeight="700" fontSize="sm" fontFamily="mono">
              NO PENDING CONSENT OR OVERRIDE PETITIONS WAITING FOR VOTE
            </Text>
          </Box>
        )}

        <Grid templateColumns={{ base: '1fr', lg: 'repeat(2, 1fr)' }} gap={6}>
          {consents.map(c => (
            <Card.Root key={c.id} border="1px solid" borderColor="#233041" borderRadius="none" shadow="none" bg="#0d121a" overflow="hidden">
              <Box bg="#121a24" py={3} px={4} borderBottom="1px solid" borderColor="#233041">
                <HStack justifyContent="space-between">
                  <Badge bg="#1e293b" color="#c084fc" border="1px solid #c084fc" borderRadius="none" fontSize="9px" fontWeight="900" fontFamily="mono" px={2} py={0.5}>
                    {c.action_type.replace(/_/g, ' ').toUpperCase()}
                  </Badge>
                  <Badge bg="#2a2215" color="#fbbf24" border="1px solid #fbbf24" borderRadius="none" fontSize="9px" fontWeight="900" fontFamily="mono" px={2} py={0.5}>
                    PENDING VOTE
                  </Badge>
                </HStack>
              </Box>
              <Card.Body p={5}>
                <VStack gap={4} alignItems="stretch">
                  <Box>
                    <Text fontSize="9px" color="#547192" fontWeight="800" letterSpacing="wider" textTransform="uppercase" mb={1} fontFamily="mono">
                      TARGET LEDGER RECORD ID
                    </Text>
                    <Text fontSize="xs" fontFamily="mono" color="#ffffff" fontWeight="700" wordBreak="break-all" bg="#080b10" p={2.5} border="1px solid" borderColor="#1e293b">
                      {c.target_record_id}
                    </Text>
                  </Box>
                  <Box>
                    <Text fontSize="9px" color="#547192" fontWeight="800" letterSpacing="wider" textTransform="uppercase" fontFamily="mono">
                      PETITION INITIATED TIMESTAMP
                    </Text>
                    <Text fontSize="xs" color="#a3b8cc" fontWeight="700" fontFamily="mono">
                      {new Date(c.created_at).toLocaleString()}
                    </Text>
                  </Box>
                  <HStack gap={3} mt={2}>
                    <Button
                      bg="#00ff66"
                      color="#070a0e"
                      size="sm"
                      borderRadius="none"
                      fontWeight="900"
                      fontFamily="mono"
                      fontSize="xs"
                      flex={1}
                      loading={loading}
                      onClick={() => handleVote(c.id, true)}
                      _hover={{ bg: '#00cc52' }}
                    >
                      CAST AFFIRMATIVE VOTE
                    </Button>
                    <Button
                      color="#ef4444"
                      variant="outline"
                      borderColor="#4a1d1d"
                      size="sm"
                      borderRadius="none"
                      fontWeight="900"
                      fontFamily="mono"
                      fontSize="xs"
                      flex={1}
                      loading={loading}
                      onClick={() => handleVote(c.id, false)}
                      _hover={{ bg: '#2c1515', borderColor: '#ef4444' }}
                    >
                      CAST NEGATIVE VOTE
                    </Button>
                  </HStack>
                </VStack>
              </Card.Body>
            </Card.Root>
          ))}
        </Grid>
      </Box>
    </Box>
  )
}