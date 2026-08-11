import { useState, useEffect, useCallback } from 'react'
import { toast } from 'sonner'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import Navbar from '../components/Navbar'
import { useNavigate } from 'react-router-dom'
import {
  Box, Button, Grid, Text, VStack, HStack,
  Card, Badge, Tabs, Code, Spinner, Heading, Table
} from '@chakra-ui/react'

export default function Dashboard() {
  const { user }                          = useAuth()
  const [logs, setLogs]                   = useState([])
  const [notifications, setNotifications] = useState([])
  const [consents, setConsents]           = useState([])
  const [loadingData, setLoadingData]     = useState(true)
  const [verifying, setVerifying] = useState(false)

  // Performance stress test states
  const [testCount, setTestCount]         = useState(10)
  const [testRunning, setTestRunning]     = useState(false)
  const [testResult, setTestResult]       = useState(null)
  const [perfHistory, setPerfHistory]     = useState([])

  const navigate = useNavigate()

  const fetchAll = useCallback(async () => {
    try {
      const [logsData, notifsData, consentsData] = await Promise.all([
        api.get('/audit'),
        api.get('/notifications'),
        api.get('/consent'),
      ])
      setLogs(logsData)
      setNotifications(notifsData)
      setConsents(consentsData)
    } catch (err) {
      toast.error('Failed to load data: ' + err.message)
    } finally {
      setLoadingData(false)
    }
  }, [])

  useEffect(() => { fetchAll() }, [fetchAll])

  const handleVerifyNow = async () => {
    setVerifying(true)
    try {
      await api.post('/audit/verify-now')
      toast.success('Verification complete')
      fetchAll()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setVerifying(false)
    }
  }

  const handleRaiseConsent = async (logId) => {
    try {
      await api.post('/consent/raise', {
        action_type:      'clear_tamper_flag',
        target_record_id: logId,
      })
      toast.success('Consent request raised. Awaiting Senior Approver votes.')
      fetchAll()
    } catch (err) {
      toast.error(err.message)
    }
  }

  const handleExecute = async (consentId) => {
    try {
      await api.post('/consent/execute', { consent_request_id: consentId })
      toast.success('Action executed successfully')
      fetchAll()
    } catch (err) {
      toast.error(err.message)
    }
  }

  const handleMarkRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`)
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n))
    } catch (err) {
      toast.error(err.message)
    }
  }

  const handleSimulateTamper = async (logId) => {
    try {
      await api.post(`/audit/${logId}/tamper`)
      toast.success('Simulated database tampering. Run Verification to detect.')
      fetchAll()
    } catch (err) {
      toast.error('Simulation failed: ' + err.message)
    }
  }

  const handleRunPerformanceTest = async () => {
    setTestRunning(true)
    setTestResult(null)
    try {
      const res = await api.post('/performance/bulk-test', { count: testCount })
      setTestResult(res)
      toast.success(`Performance stress test completed for ${testCount} records.`)
      
      const newHistoryItem = {
        volume: res.totalEvents,
        avgLatency: `${res.avgLatencyMs} ms`,
        throughput: `${res.throughputPerSecond} events/s`,
        successRate: `${((res.successCount / res.totalEvents) * 100).toFixed(1)}%`,
        time: new Date().toLocaleTimeString()
      }
      setPerfHistory(prev => [newHistoryItem, ...prev])
      fetchAll()
    } catch (err) {
      toast.error('Stress test failed: ' + err.message)
    } finally {
      setTestRunning(false)
    }
  }

  const unreadCount    = notifications.filter(n => !n.is_read).length
  const tamperedCount  = logs.filter(l => l.verification_status === 'tampered').length
  const verifiedCount  = logs.filter(l => l.verification_status === 'verified').length
  const pendingConsents = consents.filter(c => c.status === 'pending').length

  if (loadingData) {
    return (
      <Box minH="100vh" display="flex" alignItems="center" justifyContent="center">
        <Spinner size="xl" color="#0f1e4a" />
      </Box>
    )
  }

  return (
    <Box minH="100vh" bg="#070a0e" position="relative" backgroundImage="radial-gradient(circle at 50% 5%, #0c1524 0%, #070a0e 100%)">
      <Navbar unreadCount={unreadCount} />

      <Box p={8} maxW="1400px" mx="auto">
        {/* Page Header */}
        <VStack gap={1.5} alignItems="flex-start" mb={8} borderBottom="1px solid" borderColor="#1e293b" pb={5}>
          <HStack justifyContent="space-between" w="full" flexWrap="wrap">
            <VStack alignItems="flex-start" gap={1}>
              <Heading size="xl" color="#ffffff" fontWeight="900" letterSpacing="wider" fontFamily="mono">
                TACTICAL AUDIT & CONTROL INTERFACE
              </Heading>
              <Text color="#a3b8cc" fontSize="xs" fontWeight="500" fontFamily="mono">
                REAL-TIME SECURE LOG AGGREGATOR // SYSTEM STATUS: ACTIVE
              </Text>
            </VStack>
            <Badge bg="#1a1c23" color="#00e5ff" border="1px solid #00e5ff" borderRadius="none" px={3} py={1} fontFamily="mono" fontSize="2xs" fontWeight="900">
              LEDGER KEY SECURED
            </Badge>
          </HStack>
        </VStack>

        {/* Stats Grid */}
        <Grid templateColumns="repeat(auto-fit, minmax(200px, 1fr))" gap={5} mb={8}>
          {[
            { label: 'Total Audit Logs',    value: logs.length,     color: '#ffffff',  badgeColor: '#233041', accent: '#a3b8cc' },
            { label: 'Verified On-Chain',   value: verifiedCount,   color: '#00ff66',  badgeColor: '#12251a', accent: '#00ff66' },
            { label: 'Tampered Records',    value: tamperedCount,   color: tamperedCount > 0 ? '#ef4444' : '#547192', badgeColor: tamperedCount > 0 ? '#2c1515' : '#141822', accent: '#ef4444' },
            { label: 'Unread Alerts',       value: unreadCount,     color: unreadCount > 0 ? '#fbbf24' : '#547192', badgeColor: unreadCount > 0 ? '#2a2215' : '#141822', accent: '#fbbf24' },
            { label: 'Pending Overrides',   value: pendingConsents, color: pendingConsents > 0 ? '#c084fc' : '#547192', badgeColor: pendingConsents > 0 ? '#25152c' : '#141822', accent: '#c084fc' },
          ].map(stat => (
            <Card.Root key={stat.label} border="1px solid" borderColor="#233041" bg="#0d121a" borderRadius="none" shadow="none">
              <Card.Body py={4} px={5}>
                <HStack justifyContent="space-between" alignItems="baseline">
                  <Text fontSize="3xl" fontWeight="900" color={stat.color} fontFamily="mono" letterSpacing="tight">{stat.value}</Text>
                  <Box w="6px" h="6px" borderRadius="full" bg={stat.accent} shadow={`0 0 8px ${stat.accent}`} />
                </HStack>
                <Text fontSize="9px" color="#a3b8cc" fontWeight="800" fontFamily="mono" letterSpacing="wider" textTransform="uppercase" mt={1}>{stat.label}</Text>
              </Card.Body>
            </Card.Root>
          ))}
        </Grid>

        {/* Pending Approval Banner */}
        {user?.role === 'senior_approver' && pendingConsents > 0 && (
          <Box p={4.5} bg="#25152c" border="1px solid" borderColor="#c084fc" borderRadius="none" mb={6}>
            <HStack justifyContent="space-between" flexWrap="wrap" gap={3}>
              <HStack gap={3}>
                <Badge bg="#c084fc" color="#070a0e" borderRadius="none" fontSize="2xs" fontWeight="900" fontFamily="mono" px={2} py={0.5}>PENDING ACTION</Badge>
                <Text fontSize="xs" color="#e9d5ff" fontWeight="700" fontFamily="mono">
                  ACTION REQUIRED: Cryptographic signature needed on consensus override queue. ({pendingConsents} pending)
                </Text>
              </HStack>
              <Button 
                bg="#c084fc" 
                color="#070a0e" 
                size="xs" 
                borderRadius="none" 
                fontWeight="900" 
                fontFamily="mono"
                onClick={() => navigate('/approvals')}
                _hover={{ bg: '#a855f7' }}
              >
                ACCESS APPROVAL TERMINAL
              </Button>
            </HStack>
          </Box>
        )}

        {/* Main 2-Column Workspace */}
        <Grid templateColumns={{ base: '1fr', xl: '1fr 340px' }} gap={8} alignItems="flex-start">
          
          {/* Main Left Pane - Tabs */}
          <Box>
            <Tabs.Root defaultValue="logs" variant="line">
              <Tabs.List mb={5} borderBottom="1px solid" borderColor="#233041" gap={6}>
                <Tabs.Trigger 
                  value="logs" 
                  px={1} 
                  py={3} 
                  fontWeight="800" 
                  fontSize="xs" 
                  fontFamily="mono" 
                  color="#a3b8cc"
                  _selected={{ color: '#00ff66', borderBottom: '2px solid', borderBottomColor: '#00ff66' }}
                  _hover={{ color: '#ffffff' }}
                >
                  AUDIT RECORDS
                  {tamperedCount > 0 && (
                    <Badge bg="#ef4444" color="#ffffff" borderRadius="none" fontSize="9px" px={1.5} py={0.2} ml={2}>{tamperedCount}</Badge>
                  )}
                </Tabs.Trigger>
                <Tabs.Trigger 
                  value="notifications" 
                  px={1} 
                  py={3} 
                  fontWeight="800" 
                  fontSize="xs" 
                  fontFamily="mono" 
                  color="#a3b8cc"
                  _selected={{ color: '#00ff66', borderBottom: '2px solid', borderBottomColor: '#00ff66' }}
                  _hover={{ color: '#ffffff' }}
                >
                  SECURE NOTIFICATIONS
                  {unreadCount > 0 && (
                    <Badge bg="#fbbf24" color="#070a0e" borderRadius="none" fontSize="9px" px={1.5} py={0.2} ml={2}>{unreadCount}</Badge>
                  )}
                </Tabs.Trigger>
                <Tabs.Trigger 
                  value="consents" 
                  px={1} 
                  py={3} 
                  fontWeight="800" 
                  fontSize="xs" 
                  fontFamily="mono" 
                  color="#a3b8cc"
                  _selected={{ color: '#00ff66', borderBottom: '2px solid', borderBottomColor: '#00ff66' }}
                  _hover={{ color: '#ffffff' }}
                >
                  OVERRIDE REQUESTS
                  {pendingConsents > 0 && (
                    <Badge bg="#c084fc" color="#070a0e" borderRadius="none" fontSize="9px" px={1.5} py={0.2} ml={2}>{pendingConsents}</Badge>
                  )}
                </Tabs.Trigger>
                <Tabs.Trigger 
                  value="performance" 
                  px={1} 
                  py={3} 
                  fontWeight="800" 
                  fontSize="xs" 
                  fontFamily="mono" 
                  color="#a3b8cc"
                  _selected={{ color: '#00ff66', borderBottom: '2px solid', borderBottomColor: '#00ff66' }}
                  _hover={{ color: '#ffffff' }}
                >
                  STRESS METRICS
                </Tabs.Trigger>
              </Tabs.List>

              {/* LOGS TAB */}
              <Tabs.Content value="logs" p={0}>
                <VStack gap={4} alignItems="stretch">
                  {logs.length === 0 && (
                    <Box py={16} textAlign="center" border="1px dashed" borderColor="#233041" bg="#0d121a">
                      <Text color="#547192" fontWeight="700" fontSize="sm" fontFamily="mono">NO SECURE SYSTEM LOGS RECOVERED</Text>
                    </Box>
                  )}
                  {logs.map(log => (
                    <Card.Root key={log.log_id} bg="#0d121a" border="1px solid" borderColor="#233041" borderRadius="none" shadow="none" overflow="hidden">
                      <Box bg="#121a24" py={3} px={4} borderBottom="1px solid" borderColor="#233041">
                        <HStack justifyContent="space-between">
                          <Badge bg="#1e293b" color="#38bdf8" border="1px solid #38bdf8" borderRadius="none" fontSize="9px" fontWeight="900" fontFamily="mono" px={2} py={0.5}>
                            {log.event_type.replace(/_/g, ' ').toUpperCase()}
                          </Badge>
                          <Badge 
                            bg={log.verification_status === 'verified' ? '#12251a' : (log.verification_status === 'tampered' ? '#2c1515' : '#141822')}
                            color={log.verification_status === 'verified' ? '#00ff66' : (log.verification_status === 'tampered' ? '#ef4444' : '#a3b8cc')}
                            border="1px solid"
                            borderColor={log.verification_status === 'verified' ? '#00ff66' : (log.verification_status === 'tampered' ? '#ef4444' : '#233041')}
                            borderRadius="none" 
                            fontSize="9px" 
                            fontWeight="900"
                            fontFamily="mono"
                            px={2}
                            py={0.5}
                          >
                            {log.verification_status.toUpperCase()}
                          </Badge>
                        </HStack>
                      </Box>
                      <Card.Body p={5}>
                        <Grid templateColumns={{ base: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' }} gap={4} mb={4}>
                          <Box>
                            <Text fontSize="9px" color="#547192" fontWeight="800" letterSpacing="wider" textTransform="uppercase" mb={0.5} fontFamily="mono">TARGET RESOURCE</Text>
                            <Text fontSize="xs" fontWeight="700" color="#ffffff" fontFamily="mono">{log.resource}</Text>
                          </Box>
                          <Box>
                            <Text fontSize="9px" color="#547192" fontWeight="800" letterSpacing="wider" textTransform="uppercase" mb={0.5} fontFamily="mono">OUTCOME METRIC</Text>
                            <Text fontSize="xs" fontWeight="700" color="#ffffff" fontFamily="mono">{log.outcome}</Text>
                          </Box>
                          <Box>
                            <Text fontSize="9px" color="#547192" fontWeight="800" letterSpacing="wider" textTransform="uppercase" mb={0.5} fontFamily="mono">RECORD TIMESTAMP</Text>
                            <Text fontSize="xs" fontWeight="700" color="#ffffff" fontFamily="mono">{new Date(log.timestamp).toLocaleString()}</Text>
                          </Box>
                          <Box>
                            <Text fontSize="9px" color="#547192" fontWeight="800" letterSpacing="wider" textTransform="uppercase" mb={0.5} fontFamily="mono">IP COMM ORIGIN</Text>
                            <Text fontSize="xs" fontFamily="mono" fontWeight="700" color="#00e5ff">{log.ip_address}</Text>
                          </Box>
                        </Grid>

                        <VStack gap={2.5} alignItems="stretch" bg="#080b10" p={3.5} border="1px solid" borderColor="#1e293b">
                          <Box>
                            <Text fontSize="9px" color="#547192" fontWeight="800" letterSpacing="wider" textTransform="uppercase" mb={0.5} fontFamily="mono">SHA-256 DIGITAL ENVELOPE HASH</Text>
                            <Code fontSize="11px" color="#a855f7" wordBreak="break-all" bg="transparent" p={0} fontFamily="mono" fontWeight="700">
                              {log.sha256_hash}
                            </Code>
                          </Box>
                          <Box>
                            <Text fontSize="9px" color="#547192" fontWeight="800" letterSpacing="wider" textTransform="uppercase" mb={0.5} fontFamily="mono">ON-CHAIN LEDGER TRANSACTION</Text>
                            <Code fontSize="11px" color="#00ff66" wordBreak="break-all" bg="transparent" p={0} fontFamily="mono" fontWeight="700">
                              {log.blockchain_tx_hash || 'PENDING TRANSACTION ANCHOR'}
                            </Code>
                          </Box>
                        </VStack>

                        <HStack mt={4} gap={3} justifyContent="flex-end">
                          {log.verification_status === 'tampered' && user?.role === 'audit_officer' && (
                            <Button
                              bg="#a855f7"
                              color="#070a0e"
                              size="xs"
                              borderRadius="none"
                              fontWeight="900"
                              fontFamily="mono"
                              onClick={() => handleRaiseConsent(log.log_id)}
                              _hover={{ bg: '#c084fc' }}
                            >
                              RAISE OVERRIDE PETITION
                            </Button>
                          )}
                          {log.verification_status !== 'tampered' && (user?.role === 'audit_officer' || user?.role === 'senior_approver') && (
                            <Button
                              color="#ef4444"
                              variant="outline"
                              borderColor="#4a1d1d"
                              size="xs"
                              borderRadius="none"
                              fontWeight="900"
                              fontFamily="mono"
                              onClick={() => handleSimulateTamper(log.log_id)}
                              _hover={{ bg: '#2c1515', borderColor: '#ef4444' }}
                            >
                              SIMULATE INTERCEPT / TAMPER
                            </Button>
                          )}
                        </HStack>
                      </Card.Body>
                    </Card.Root>
                  ))}
                </VStack>
              </Tabs.Content>

              {/* NOTIFICATIONS TAB */}
              <Tabs.Content value="notifications" p={0}>
                <VStack gap={4} alignItems="stretch">
                  {notifications.length === 0 && (
                    <Box py={16} textAlign="center" border="1px dashed" borderColor="#233041" bg="#0d121a">
                      <Text color="#547192" fontWeight="700" fontSize="sm" fontFamily="mono">NO UNREAD THREAD NOTIFICATIONS</Text>
                    </Box>
                  )}
                  {notifications.map(n => (
                    <Card.Root
                      key={n.id}
                      bg="#0d121a"
                      border="1px solid"
                      borderColor="#233041"
                      borderRadius="none"
                      shadow="none"
                      overflow="hidden"
                      borderLeft="4px solid"
                      borderLeftColor={n.is_read ? '#233041' : (n.event_type.includes('tamper') ? '#ef4444' : '#00e5ff')}
                    >
                      <Card.Body p={5}>
                        <HStack justifyContent="space-between" mb={2} alignItems="flex-start">
                          <Badge 
                            bg={n.event_type.includes('tamper') ? '#2c1515' : '#141d2f'} 
                            color={n.event_type.includes('tamper') ? '#ef4444' : '#00e5ff'} 
                            border="1px solid"
                            borderColor={n.event_type.includes('tamper') ? '#ef4444' : '#00e5ff'}
                            borderRadius="none" 
                            fontSize="9px" 
                            fontWeight="900"
                            fontFamily="mono"
                            px={2}
                            py={0.5}
                          >
                            {n.event_type.toUpperCase()}
                          </Badge>
                          <Text fontSize="10px" color="#547192" fontWeight="700" fontFamily="mono">
                            {new Date(n.created_at).toLocaleString()}
                          </Text>
                        </HStack>
                        <Text fontSize="xs" color="#e2e8f0" fontWeight="600" mb={3} fontFamily="mono">{n.message}</Text>
                        {!n.is_read && (
                          <Button
                            size="xs"
                            variant="outline"
                            borderColor="#233041"
                            color="#00e5ff"
                            borderRadius="none"
                            fontWeight="900"
                            fontFamily="mono"
                            onClick={() => handleMarkRead(n.id)}
                            _hover={{ bg: '#141d2f', borderColor: '#00e5ff' }}
                          >
                            ACKNOWLEDGE TRANSMISSION
                          </Button>
                        )}
                      </Card.Body>
                    </Card.Root>
                  ))}
                </VStack>
              </Tabs.Content>

              {/* CONSENTS TAB */}
              <Tabs.Content value="consents" p={0}>
                <VStack gap={4} alignItems="stretch">
                  {consents.length === 0 && (
                    <Box py={16} textAlign="center" border="1px dashed" borderColor="#233041" bg="#0d121a">
                      <Text color="#547192" fontWeight="700" fontSize="sm" fontFamily="mono">NO OVERRIDE CONSENTS RECORDED</Text>
                    </Box>
                  )}
                  {consents.map(c => (
                    <Card.Root
                      key={c.id}
                      bg="#0d121a"
                      border="1px solid"
                      borderColor="#233041"
                      borderRadius="none"
                      shadow="none"
                      overflow="hidden"
                      borderLeft="4px solid"
                      borderLeftColor={c.status === 'executed' ? '#00e5ff' : (c.status === 'approved' ? '#00ff66' : (c.status === 'rejected' ? '#ef4444' : '#fbbf24'))}
                    >
                      <Card.Body p={5}>
                        <HStack justifyContent="space-between" mb={3}>
                          <Badge bg="#1e293b" color="#a855f7" border="1px solid #a855f7" borderRadius="none" fontSize="9px" fontWeight="900" fontFamily="mono" px={2} py={0.5}>
                            {c.action_type.replace(/_/g, ' ').toUpperCase()}
                          </Badge>
                          <Badge 
                            bg={c.status === 'approved' ? '#12251a' : (c.status === 'rejected' ? '#2c1515' : '#141822')} 
                            color={c.status === 'approved' ? '#00ff66' : (c.status === 'rejected' ? '#ef4444' : '#fbbf24')}
                            border="1px solid"
                            borderColor={c.status === 'approved' ? '#00ff66' : (c.status === 'rejected' ? '#ef4444' : '#fbbf24')}
                            borderRadius="none" 
                            fontSize="9px" 
                            fontWeight="900"
                            fontFamily="mono"
                            px={2}
                            py={0.5}
                          >
                            {c.status.toUpperCase()}
                          </Badge>
                        </HStack>
                        <Grid templateColumns={{ base: '1fr', md: '1fr 200px' }} gap={4} mb={2}>
                          <Box>
                            <Text fontSize="9px" color="#547192" fontWeight="800" letterSpacing="wider" textTransform="uppercase" mb={0.5} fontFamily="mono">TARGET RECORD ID</Text>
                            <Code fontSize="11px" color="#ffffff" wordBreak="break-all" bg="#080b10" px={1.5} py={0.5} borderRadius="none" border="1px solid #1e293b" display="block" fontFamily="mono" fontWeight="700">
                              {c.target_record_id}
                            </Code>
                          </Box>
                          <Box>
                            <Text fontSize="9px" color="#547192" fontWeight="800" letterSpacing="wider" textTransform="uppercase" mb={0.5} fontFamily="mono">TIMESTAMP INITIATED</Text>
                            <Text fontSize="xs" fontWeight="700" color="#ffffff" fontFamily="mono">{new Date(c.created_at).toLocaleString()}</Text>
                          </Box>
                        </Grid>
                        {c.status === 'approved' && user?.role === 'audit_officer' && (
                          <Button
                            bg="#00ff66"
                            color="#070a0e"
                            size="xs"
                            borderRadius="none"
                            fontWeight="900"
                            fontFamily="mono"
                            mt={2}
                            onClick={() => handleExecute(c.id)}
                            _hover={{ bg: '#00cc52' }}
                          >
                            EXECUTE APPROVED OVERRIDE
                          </Button>
                        )}
                      </Card.Body>
                    </Card.Root>
                  ))}
                </VStack>
              </Tabs.Content>

              {/* PERFORMANCE TAB */}
              <Tabs.Content value="performance" p={0}>
                <VStack gap={6} alignItems="stretch">
                  <Card.Root border="1px solid" borderColor="#233041" bg="#0d121a" borderRadius="none" shadow="none" overflow="hidden">
                    <Box bg="#121a24" py={3} px={4} borderBottom="1px solid" borderColor="#233041">
                      <Heading size="xs" color="#ffffff" fontWeight="900" letterSpacing="wide" fontFamily="mono" textTransform="uppercase">
                        System Stress Testing Panel
                      </Heading>
                    </Box>
                    <Card.Body p={5}>
                      <Text fontSize="xs" color="#a3b8cc" mb={4} fontWeight="500" fontFamily="mono" lineHeight="relaxed">
                        Execute parallel synthetic transaction thread injections. This tests multi-user SHA-256 validation lag and Smart Contract transaction verification intervals for standard compliance audits.
                      </Text>
                      <HStack mb={5} gap={3} flexWrap="wrap">
                        <Text fontSize="xs" fontWeight="800" color="#a3b8cc" textTransform="uppercase" fontFamily="mono">Injected Thread Log Count:</Text>
                        {[10, 50, 100, 500, 1000].map(c => (
                          <Button
                            key={c}
                            size="xs"
                            borderRadius="none"
                            variant={testCount === c ? 'solid' : 'outline'}
                            borderColor="#233041"
                            bg={testCount === c ? '#00e5ff' : 'transparent'}
                            color={testCount === c ? '#070a0e' : '#a3b8cc'}
                            onClick={() => setTestCount(c)}
                            disabled={testRunning}
                            px={3.5}
                            fontWeight="900"
                            fontFamily="mono"
                            _hover={{ bg: '#00b4cc', color: '#070a0e' }}
                          >
                            {c}
                          </Button>
                        ))}
                      </HStack>
                      <Button
                        bg="#00ff66"
                        color="#070a0e"
                        size="sm"
                        borderRadius="none"
                        fontWeight="900"
                        fontFamily="mono"
                        loading={testRunning}
                        loadingText={`PROPAGATING ${testCount} TRANSACTION BLOCKS...`}
                        onClick={handleRunPerformanceTest}
                        _hover={{ bg: '#00cc52' }}
                        w="full"
                      >
                        LAUNCH TRANSACTION INJECTION
                      </Button>
                    </Card.Body>
                  </Card.Root>

                  {testResult && (
                    <VStack gap={3} alignItems="stretch">
                      <Heading size="xs" color="#00ff66" fontWeight="900" letterSpacing="wide" fontFamily="mono" textTransform="uppercase">
                        LAST INJECTION EXPERIMENT METRICS
                      </Heading>
                      <Grid templateColumns={{ base: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' }} gap={4}>
                        {[
                          { label: 'Total Logs Written', value: testResult.totalEvents, unit: 'records compiled', color: '#00e5ff', accent: 'cyan' },
                          { label: 'Processing Duration', value: `${testResult.totalTimeMs} ms`, unit: 'total runtime', color: '#fbbf24', accent: 'yellow' },
                          { label: 'Calculated Lag', value: `${testResult.avgLatencyMs} ms`, unit: 'average per log', color: '#38bdf8', accent: 'blue' },
                          { label: 'Fastest Node Write', value: `${testResult.minLatencyMs} ms`, unit: 'minimum latency', color: '#00ff66', accent: 'green' },
                          { label: 'Slowest Node Write', value: `${testResult.maxLatencyMs} ms`, unit: 'maximum latency', color: '#ef4444', accent: 'red' },
                          { label: 'System Throughput', value: `${testResult.throughputPerSecond} logs/s`, unit: 'propagation rate', color: '#c084fc', accent: 'purple' },
                          { label: 'On-Chain Sync Latency', value: `${testResult.blockchainAnchoringAvgMs} ms`, unit: 'contract anchor avg', color: '#f472b6', accent: 'pink' },
                          { label: 'Success Transactions', value: testResult.successCount, unit: 'integrity verified', color: '#00ff66', accent: 'green' },
                          { label: 'Failed Transactions', value: testResult.failCount, unit: 'verification failures', color: '#ef4444', accent: 'red' },
                        ].map(metric => (
                          <Card.Root key={metric.label} border="1px solid" borderColor="#233041" bg="#0d121a" borderRadius="none" shadow="none">
                            <Card.Body py={3.5} px={4}>
                              <Text fontSize="xl" fontWeight="900" color={metric.color} letterSpacing="tight" fontFamily="mono">
                                {metric.value}
                              </Text>
                              <Text fontSize="9px" color="#a3b8cc" fontWeight="800" textTransform="uppercase" letterSpacing="wider" mt={1} fontFamily="mono">{metric.label}</Text>
                              <Text fontSize="9px" color="#547192" fontWeight="500" fontFamily="mono">{metric.unit}</Text>
                            </Card.Body>
                          </Card.Root>
                        ))}
                      </Grid>
                    </VStack>
                  )}

                  <VStack gap={2.5} alignItems="stretch">
                    <Heading size="xs" color="#ffffff" fontWeight="900" letterSpacing="wide" fontFamily="mono" textTransform="uppercase">INJECTION HISTORY INDEX</Heading>
                    <Box overflowX="auto" border="1px solid" borderColor="#233041">
                      <Table.Root size="sm" variant="simple" bg="#0d121a">
                        <Table.Header bg="#121a24">
                          <Table.Row borderBottom="1px solid" borderColor="#233041">
                            <Table.ColumnHeader color="#a3b8cc" fontWeight="800" fontSize="9px" textTransform="uppercase" py={2.5} fontFamily="mono" borderBottom="1px solid #233041">Batch Volume</Table.ColumnHeader>
                            <Table.ColumnHeader color="#a3b8cc" fontWeight="800" fontSize="9px" textTransform="uppercase" py={2.5} fontFamily="mono" borderBottom="1px solid #233041">Avg Node Latency</Table.ColumnHeader>
                            <Table.ColumnHeader color="#a3b8cc" fontWeight="800" fontSize="9px" textTransform="uppercase" py={2.5} fontFamily="mono" borderBottom="1px solid #233041">Throughput Rate</Table.ColumnHeader>
                            <Table.ColumnHeader color="#a3b8cc" fontWeight="800" fontSize="9px" textTransform="uppercase" py={2.5} fontFamily="mono" borderBottom="1px solid #233041">Ledger Success Rate</Table.ColumnHeader>
                            <Table.ColumnHeader color="#a3b8cc" fontWeight="800" fontSize="9px" textTransform="uppercase" py={2.5} fontFamily="mono" borderBottom="1px solid #233041">Timestamp (UTC)</Table.ColumnHeader>
                          </Table.Row>
                        </Table.Header>
                        <Table.Body>
                          {perfHistory.map((item, idx) => (
                            <Table.Row key={idx} borderBottom="1px solid" borderColor="#1e293b" _hover={{ bg: '#121a24' }}>
                              <Table.Cell fontSize="xs" fontWeight="900" color="#ffffff" py={2.5} fontFamily="mono">{item.volume}</Table.Cell>
                              <Table.Cell fontSize="xs" color="#a3b8cc" py={2.5} fontFamily="mono">{item.avgLatency}</Table.Cell>
                              <Table.Cell fontSize="xs" color="#00ff66" fontWeight="700" py={2.5} fontFamily="mono">{item.throughput}</Table.Cell>
                              <Table.Cell py={2.5} fontFamily="mono">
                                <Badge bg="#12251a" color="#00ff66" border="1px solid #00ff66" borderRadius="none" fontSize="9px" fontWeight="900">
                                  {item.successRate}
                                </Badge>
                              </Table.Cell>
                              <Table.Cell fontSize="xs" color="#547192" py={2.5} fontFamily="mono">{item.time}</Table.Cell>
                            </Table.Row>
                          ))}
                          {perfHistory.length === 0 && (
                            <Table.Row>
                              <Table.Cell colSpan={5} textAlign="center" py={6} fontSize="xs" color="#547192" fontWeight="700" fontFamily="mono">
                                NO TRANSACTION EXPERIMENTS RECORDED IN THIS TERMINAL SESSION
                              </Table.Cell>
                            </Table.Row>
                          )}
                        </Table.Body>
                      </Table.Root>
                    </Box>
                  </VStack>

                  <Box p={4.5} borderRadius="none" bg="#121a24" border="1px solid" borderColor="#233041" mt={2}>
                    <Text fontSize="10px" color="#a3b8cc" fontWeight="500" lineHeight="relaxed" fontFamily="mono">
                      * NOTE: Stress test telemetry guarantees performance verification compliance under Section-4 of military protocol. Statistics are cleared on terminal session restart.
                    </Text>
                  </Box>
                </VStack>
              </Tabs.Content>
            </Tabs.Root>
          </Box>

          {/* Right Side Pane - Operations Sidebar */}
          <VStack gap={6} alignItems="stretch" className="no-print">
            
            {/* Quick Actions Card */}
            <Card.Root border="1px solid" borderColor="#233041" borderRadius="none" shadow="none" bg="#0d121a" overflow="hidden">
              <Box bg="#121a24" py={3.5} px={4} borderBottom="1px solid" borderColor="#233041">
                <Heading size="xs" color="#ffffff" fontWeight="900" letterSpacing="wide" fontFamily="mono" textTransform="uppercase">
                  LEDGER OPERATIONS
                </Heading>
              </Box>
              <Card.Body p={5}>
                <VStack gap={4} alignItems="stretch">
                  
                  {/* Run Verification Button */}
                  <Box>
                    <Text fontSize="9px" color="#547192" fontWeight="800" letterSpacing="wider" textTransform="uppercase" mb={1.5} fontFamily="mono">
                      CRYPTOGRAPHIC AUDIT
                    </Text>
                    <Button
                      bg="#00ff66"
                      color="#070a0e"
                      size="sm"
                      loading={verifying}
                      loadingText="COMPILING CRYPTO LEDGER..."
                      onClick={handleVerifyNow}
                      w="full"
                      borderRadius="none"
                      fontWeight="900"
                      fontSize="xs"
                      fontFamily="mono"
                      _hover={{ bg: '#00cc52' }}
                    >
                      EXECUTE LEDGER AUDIT
                    </Button>
                  </Box>

                  {/* Navigation Links */}
                  <Box borderTop="1px solid" borderColor="#1e293b" pt={4}>
                    <Text fontSize="9px" color="#547192" fontWeight="800" letterSpacing="wider" textTransform="uppercase" mb={2.5} fontFamily="mono">
                      COGNITIVE RUNTIME SEC-LEVEL
                    </Text>
                    <VStack gap={2} alignItems="stretch">
                      
                      {user?.role === 'senior_approver' && (
                        <Button
                          color="#c084fc"
                          variant="outline"
                          borderColor="#3b2254"
                          size="sm"
                          borderRadius="none"
                          onClick={() => navigate('/approvals')}
                          justifyContent="flex-start"
                          fontWeight="900"
                          fontFamily="mono"
                          fontSize="2xs"
                          _hover={{ bg: '#25152c', borderColor: '#c084fc' }}
                        >
                          &gt; MY SIGNATURE PANEL
                        </Button>
                      )}

                      {user?.role === 'audit_officer' && (
                        <Button
                          color="#38bdf8"
                          variant="outline"
                          borderColor="#142d42"
                          size="sm"
                          borderRadius="none"
                          onClick={() => navigate('/participants')}
                          justifyContent="flex-start"
                          fontWeight="900"
                          fontFamily="mono"
                          fontSize="2xs"
                          _hover={{ bg: '#141d2f', borderColor: '#38bdf8' }}
                        >
                          &gt; REGISTRY OPERATORS
                        </Button>
                      )}

                      {(user?.role === 'audit_officer' || user?.role === 'senior_approver') && (
                        <>
                          <Button
                            color="#c084fc"
                            variant="outline"
                            borderColor="#3b2254"
                            size="sm"
                            borderRadius="none"
                            onClick={() => navigate('/approvals')}
                            justifyContent="flex-start"
                            fontWeight="900"
                            fontFamily="mono"
                            fontSize="2xs"
                            _hover={{ bg: '#25152c', borderColor: '#c084fc' }}
                          >
                            &gt; OVERRIDE MANAGER
                          </Button>
                          <Button
                            color="#00ff66"
                            variant="outline"
                            borderColor="#12251a"
                            size="sm"
                            borderRadius="none"
                            onClick={() => navigate('/report')}
                            justifyContent="flex-start"
                            fontWeight="900"
                            fontFamily="mono"
                            fontSize="2xs"
                            _hover={{ bg: '#12251a', borderColor: '#00ff66' }}
                          >
                            &gt; EXPORT EVALUATION REPORT
                          </Button>
                        </>
                      )}

                    </VStack>
                  </Box>
                </VStack>
              </Card.Body>
            </Card.Root>

            {/* Information Context Card */}
            <Card.Root border="1px solid" borderColor="#233041" borderRadius="none" shadow="none" bg="#0d121a" overflow="hidden">
              <Box bg="#121a24" py={3} px={4} borderBottom="1px solid" borderColor="#233041">
                <Heading size="xs" color="#ffffff" fontWeight="900" letterSpacing="wide" fontFamily="mono" textTransform="uppercase">
                  SECURITY BRIEFING
                </Heading>
              </Box>
              <Card.Body p={4}>
                <VStack gap={2.5} alignItems="stretch">
                  <Box>
                    <Text fontSize="9px" color="#547192" fontWeight="800" letterSpacing="wider" textTransform="uppercase" fontFamily="mono">OPERATOR SIGNATURE ID</Text>
                    <Text fontSize="xs" color="#ffffff" fontWeight="700" fontFamily="mono">{user?.email}</Text>
                  </Box>
                  <Box>
                    <Text fontSize="9px" color="#547192" fontWeight="800" letterSpacing="wider" textTransform="uppercase" fontFamily="mono">SECURITY CLEARANCE</Text>
                    <Text fontSize="xs" color="#00ff66" fontWeight="700" fontFamily="mono">
                      {user?.role?.replace(/_/g, ' ').toUpperCase()}
                    </Text>
                  </Box>
                  <Box borderTop="1px solid" borderColor="#1e293b" pt={2.5}>
                    <Text fontSize="10px" color="#a3b8cc" fontWeight="500" lineHeight="relaxed" fontFamily="mono">
                      Your identity contains cryptographically generated keys. Every verification, override petition, and stress simulation is signed on-ledger and audited under federal authority laws.
                    </Text>
                  </Box>
                </VStack>
              </Card.Body>
            </Card.Root>

          </VStack>
        </Grid>
      </Box>
    </Box>
  )
}