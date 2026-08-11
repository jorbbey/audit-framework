import { useState } from 'react'
import { toast } from 'sonner'
import { api } from '../services/api'
import Navbar from '../components/Navbar'
import {
  Box, Button, Grid, Heading, Text, VStack,
  Card, Code
} from '@chakra-ui/react'

const generateRandomIp = () => {
  return `192.168.1.${Math.floor(Math.random() * 254) + 1}`
}

const EVENT_GROUPS = [
  {
    title: 'Authentication Events',
    color: '#00e5ff',
    bgHover: 'rgba(0, 229, 255, 0.08)',
    border: '#006680',
    events: [
      { label: 'Successful Login',  type: 'login_success',  resource: 'Authentication Gateway', outcome: 'success' },
      { label: 'Failed Login',      type: 'login_failed',   resource: 'Authentication Gateway', outcome: 'failed'  },
    ],
  },
  {
    title: 'File Access',
    color: '#00ff66',
    bgHover: 'rgba(0, 255, 102, 0.08)',
    border: '#006629',
    events: [
      { label: 'Access Personnel Records',   type: 'file_access', resource: 'Personnel Records',   outcome: 'success' },
      { label: 'Access Mission Briefings',   type: 'file_access', resource: 'Mission Briefings',   outcome: 'success' },
      { label: 'Access Intelligence Report', type: 'file_access', resource: 'Intelligence Report', outcome: 'success' },
    ],
  },
  {
    title: 'Data Modification',
    color: '#fbbf24',
    bgHover: 'rgba(251, 191, 36, 0.08)',
    border: '#805b00',
    events: [
      { label: 'Modify Equipment Inventory', type: 'data_modification', resource: 'Equipment Inventory', outcome: 'modified' },
      { label: 'Modify Communication Logs',  type: 'data_modification', resource: 'Communication Logs',  outcome: 'modified' },
    ],
  },
  {
    title: 'Unauthorised Access Attempts',
    color: '#ef4444',
    bgHover: 'rgba(239, 68, 68, 0.08)',
    border: '#661111',
    events: [
      { label: 'Attempt: Top Secret Vault',     type: 'unauthorized_access', resource: 'Top Secret Vault',     outcome: 'denied' },
      { label: 'Attempt: Nuclear Launch Codes', type: 'unauthorized_access', resource: 'Nuclear Launch Codes', outcome: 'denied' },
    ],
  },
]

export default function SystemSimulation() {
  const [loading, setLoading] = useState(false)
  const [lastLog, setLastLog] = useState(null)

  const logEvent = async (type, resource, outcome) => {
    setLoading(true)
    try {
      const data = await api.post('/audit', {
        event_type: type,
        resource,
        outcome,
        ip_address: generateRandomIp(),
      })
      setLastLog(data)
      toast.success(`Event logged and anchored on blockchain`)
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
            TACTICAL SIMULATION DECK
          </Heading>
          <Text color="#a3b8cc" fontSize="xs" fontWeight="500" fontFamily="mono">
            SECURE AUDITING UNIT // EMULATE LIVE SYSTEM TELEMETRY TO RECORD BLOCKCHAIN-ANCHORED CRYPTOGRAPHIC EVENTS
          </Text>
        </VStack>

        <Grid templateColumns="repeat(auto-fit, minmax(260px, 1fr))" gap={6} mb={8}>
          {EVENT_GROUPS.map(group => (
            <Card.Root key={group.title} bg="#0d121a" border="1px solid" borderColor="#233041" borderRadius="none" shadow="none" overflow="hidden">
              <Box bg="#121a24" py={3} px={4} borderBottom="1px solid" borderColor="#233041">
                <Heading size="xs" color="#ffffff" fontWeight="900" letterSpacing="wider" fontFamily="mono" textTransform="uppercase">
                  {group.title}
                </Heading>
              </Box>
              <Card.Body p={4}>
                <VStack alignItems="stretch" gap={2}>
                  {group.events.map(ev => (
                    <Button
                      key={ev.label}
                      variant="outline"
                      size="sm"
                      loading={loading}
                      onClick={() => logEvent(ev.type, ev.resource, ev.outcome)}
                      justifyContent="flex-start"
                      borderRadius="none"
                      px={3}
                      py={4}
                      fontWeight="700"
                      fontFamily="mono"
                      fontSize="xs"
                      borderWidth="1px"
                      borderColor={group.border}
                      color={group.color}
                      bg="transparent"
                      _hover={{ bg: group.bgHover, borderColor: group.color }}
                    >
                      {ev.label}
                    </Button>
                  ))}
                </VStack>
              </Card.Body>
            </Card.Root>
          ))}
        </Grid>

        {lastLog && (
          <Card.Root bg="#061210" border="1px solid" borderColor="#00ff66" borderRadius="none" shadow="0 0 16px rgba(0, 255, 102, 0.05)">
            <Box bg="#0c2419" py={3} px={4} borderBottom="1px solid" borderColor="#00ff66">
              <Heading size="xs" color="#00ff66" fontWeight="900" letterSpacing="wider" fontFamily="mono" textTransform="uppercase">
                &gt;_ BLOCKCHAIN STATUS: LEDGER TRANSACTION DEPLOYED SECURE
              </Heading>
            </Box>
            <Card.Body p={5}>
              <Grid templateColumns={{ base: '1fr', md: 'repeat(3, 1fr)' }} gap={6}>
                <Box>
                  <Text fontSize="9px" color="#547192" fontWeight="800" letterSpacing="wider" textTransform="uppercase" mb={1.5} fontFamily="mono">LEDGER LOG IDENTITY</Text>
                  <Code fontSize="xs" bg="#080b10" color="#00e5ff" border="1px solid" borderColor="#111f33" px={2} py={1} borderRadius="none" display="block" wordBreak="break-all" fontFamily="mono">
                    {lastLog.log_id}
                  </Code>
                </Box>
                <Box>
                  <Text fontSize="9px" color="#547192" fontWeight="800" letterSpacing="wider" textTransform="uppercase" mb={1.5} fontFamily="mono">INTEGRITY SHA-256 HASH</Text>
                  <Code fontSize="xs" bg="#080b10" color="#c084fc" border="1px solid" borderColor="#1f1133" px={2} py={1} borderRadius="none" display="block" wordBreak="break-all" fontFamily="mono">
                    {lastLog.sha256_hash}
                  </Code>
                </Box>
                <Box>
                  <Text fontSize="9px" color="#547192" fontWeight="800" letterSpacing="wider" textTransform="uppercase" mb={1.5} fontFamily="mono">BLOCKCHAIN TRANSMISSION HASH</Text>
                  <Code fontSize="xs" bg="#080b10" color="#00ff66" border="1px solid" borderColor="#0b2416" px={2} py={1} borderRadius="none" display="block" wordBreak="break-all" fontFamily="mono">
                    {lastLog.blockchain_tx_hash}
                  </Code>
                </Box>
              </Grid>
            </Card.Body>
          </Card.Root>
        )}
      </Box>
    </Box>
  )
}