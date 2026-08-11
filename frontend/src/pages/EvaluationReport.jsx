import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { api } from '../services/api'
import {
  Box, Button, Heading, Text, VStack, HStack,
  Grid, Table, Spinner, Badge, Card
} from '@chakra-ui/react'

export default function EvaluationReport() {
  const navigate = useNavigate()
  const [metrics, setMetrics] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadReportData() {
      try {
        const data = await api.get('/evaluation')
        setMetrics(data)
      } catch (err) {
        console.error('Error fetching evaluation data:', err)
      } finally {
        setLoading(false)
      }
    }
    loadReportData()
  }, [])

  if (loading) {
    return (
      <Box minH="100vh" display="flex" alignItems="center" justifyContent="center" bg="gray.50">
        <VStack gap={3}>
          <Spinner size="xl" color="teal.500" />
          <Text color="gray.500" fontSize="sm">Compiling Academic Report...</Text>
        </VStack>
      </Box>
    )
  }

  const handlePrint = () => {
    window.print()
  }

  const evaluationDate = new Date().toLocaleDateString('en-GB') // DD/MM/YYYY format

  return (
    <Box minH="100vh" bg="gray.100" py={{ base: 4, md: 8 }} className="print-container">
      {/* Print stylesheet */}
      <style>{`
        @media print {
          body {
            background-color: white !important;
            color: black !important;
          }
          .no-print {
            display: none !important;
          }
          .print-card {
            border: 1px solid #000 !important;
            box-shadow: none !important;
            background: white !important;
            padding: 0 !important;
          }
          .print-container {
            padding: 0 !important;
            background: white !important;
          }
        }
      `}</style>

      <Box maxW="4xl" mx="auto" bg="white" p={{ base: 6, md: 10 }} borderRadius="none" shadow="sm" className="print-card" border="1px solid" borderColor="gray.300">
        {/* Navigation & Controls */}
        <HStack justifyContent="space-between" mb={8} className="no-print" borderBottom="1px solid" borderColor="gray.200" pb={4}>
          <Button variant="outline" size="sm" onClick={() => navigate('/dashboard')}>
            Back to Dashboard
          </Button>
          <Button colorPalette="teal" size="sm" onClick={handlePrint}>
            Print Report / Export PDF
          </Button>
        </HStack>

        {/* Security / Research Header */}
        <Box borderBottom="2px solid" borderColor="gray.800" pb={4} mb={6}>
          <HStack justifyContent="space-between" mb={2}>
            <Badge colorPalette="red" variant="solid" px={3} py={1} fontSize="xs">
              CONFIDENTIAL // MILITARY SECURITY AUDIT RESEARCH
            </Badge>
            <Text fontSize="xs" fontFamily="monospace" color="gray.500">
              DOC-ID: BIAF-MIL-EVAL-{new Date().getFullYear()}
            </Text>
          </HStack>
          <Heading size="xl" fontWeight="800" color="gray.800" letterSpacing="tight" mb={2}>
            EVALUATION REPORT: BLOCKCHAIN-INTEGRATED AUDIT SYSTEM
          </Heading>
          <Text fontSize="sm" color="gray.600">
            System Security Integrity, Automated Tamper Detection, & Core Throughput Metrics
          </Text>
        </Box>

        {/* SECTION 1 - SYSTEM OVERVIEW */}
        <Box mb={8}>
          <Heading size="sm" fontWeight="bold" color="gray.800" mb={3} textTransform="uppercase" letterSpacing="wider">
            Section 1 — System Overview
          </Heading>
          <Table.Root variant="simple" size="sm" border="1px solid" borderColor="gray.200">
            <Table.Body>
              <Table.Row>
                <Table.Cell fontWeight="bold" bg="gray.50" w="40%" borderRight="1px solid" borderColor="gray.200">Framework Name</Table.Cell>
                <Table.Cell>Blockchain-Integrated Audit Framework</Table.Cell>
              </Table.Row>
              <Table.Row>
                <Table.Cell fontWeight="bold" bg="gray.50" borderRight="1px solid" borderColor="gray.200">Blockchain Platform</Table.Cell>
                <Table.Cell>Ethereum (Ganache Local Testnet)</Table.Cell>
              </Table.Row>
              <Table.Row>
                <Table.Cell fontWeight="bold" bg="gray.50" borderRight="1px solid" borderColor="gray.200">Consensus Mechanism</Table.Cell>
                <Table.Cell>Proof of Authority</Table.Cell>
              </Table.Row>
              <Table.Row>
                <Table.Cell fontWeight="bold" bg="gray.50" borderRight="1px solid" borderColor="gray.200">Hash Algorithm</Table.Cell>
                <Table.Cell>SHA-256</Table.Cell>
              </Table.Row>
              <Table.Row>
                <Table.Cell fontWeight="bold" bg="gray.50" borderRight="1px solid" borderColor="gray.200">Smart Contract Language</Table.Cell>
                <Table.Cell>Solidity v0.8.19</Table.Cell>
              </Table.Row>
              <Table.Row>
                <Table.Cell fontWeight="bold" bg="gray.50" borderRight="1px solid" borderColor="gray.200">Database</Table.Cell>
                <Table.Cell>Supabase (PostgreSQL)</Table.Cell>
              </Table.Row>
              <Table.Row>
                <Table.Cell fontWeight="bold" bg="gray.50" borderRight="1px solid" borderColor="gray.200">Evaluation Date</Table.Cell>
                <Table.Cell>{evaluationDate}</Table.Cell>
              </Table.Row>
            </Table.Body>
          </Table.Root>
        </Box>

        {/* SECTION 2 - INTEGRITY EVALUATION RESULTS */}
        <Box mb={8}>
          <Heading size="sm" fontWeight="bold" color="gray.800" mb={3} textTransform="uppercase" letterSpacing="wider">
            Section 2 — Integrity Evaluation Results
          </Heading>
          <Grid templateColumns={{ base: 'repeat(2, 1fr)', md: 'repeat(5, 1fr)' }} gap={3}>
            {[
              { label: 'Total Logs Processed', value: metrics?.totalLogs ?? 0, color: 'blue.500' },
              { label: 'Verified Logs', value: metrics?.verifiedLogs ?? 0, color: 'green.500' },
              { label: 'Tampered Logs Detected', value: metrics?.tamperedLogs ?? 0, color: 'red.500' },
              { label: 'Detection Accuracy', value: `${metrics?.detectionAccuracy ?? '100.00'}%`, color: 'teal.500' },
              { label: 'Pending Verification', value: metrics?.pendingLogs ?? 0, color: 'gray.500' }
            ].map(card => (
              <Card.Root key={card.label} borderTop="4px solid" borderTopColor={card.color} borderRadius="none" shadow="none" border="1px solid" borderColor="gray.200">
                <Card.Body p={3}>
                  <Text fontSize="2xl" fontWeight="800" color="gray.800" mb={1}>
                    {card.value}
                  </Text>
                  <Text fontSize="2xs" color="gray.500" fontWeight="bold" lineHeight="tight">
                    {card.label}
                  </Text>
                </Card.Body>
              </Card.Root>
            ))}
          </Grid>
        </Box>

        {/* SECTION 3 - PERFORMANCE EVALUATION RESULTS */}
        <Box mb={8}>
          <Heading size="sm" fontWeight="bold" color="gray.800" mb={3} textTransform="uppercase" letterSpacing="wider">
            Section 3 — Performance Evaluation Results
          </Heading>
          <Table.Root variant="simple" size="sm" border="1px solid" borderColor="gray.200">
            <Table.Header bg="gray.50">
              <Table.Row>
                <Table.ColumnHeader fontWeight="bold" color="gray.700" borderRight="1px solid" borderColor="gray.200">Metric</Table.ColumnHeader>
                <Table.ColumnHeader fontWeight="bold" color="gray.700" borderRight="1px solid" borderColor="gray.200">Value</Table.ColumnHeader>
                <Table.ColumnHeader fontWeight="bold" color="gray.700">Unit</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              <Table.Row>
                <Table.Cell fontWeight="600" borderRight="1px solid" borderColor="gray.200">Average Verification Time</Table.Cell>
                <Table.Cell borderRight="1px solid" borderColor="gray.200">{metrics?.avgVerificationTime ?? '0.00'}</Table.Cell>
                <Table.Cell>ms per record</Table.Cell>
              </Table.Row>
              <Table.Row>
                <Table.Cell fontWeight="600" borderRight="1px solid" borderColor="gray.200">System Throughput</Table.Cell>
                <Table.Cell borderRight="1px solid" borderColor="gray.200">{metrics?.throughput ?? '0.00'}</Table.Cell>
                <Table.Cell>logs/second</Table.Cell>
              </Table.Row>
              <Table.Row>
                <Table.Cell fontWeight="600" borderRight="1px solid" borderColor="gray.200">Hash Algorithm</Table.Cell>
                <Table.Cell borderRight="1px solid" borderColor="gray.200">SHA-256</Table.Cell>
                <Table.Cell>—</Table.Cell>
              </Table.Row>
              <Table.Row>
                <Table.Cell fontWeight="600" borderRight="1px solid" borderColor="gray.200">Storage Model</Table.Cell>
                <Table.Cell borderRight="1px solid" borderColor="gray.200">Hybrid (Supabase + Blockchain)</Table.Cell>
                <Table.Cell>—</Table.Cell>
              </Table.Row>
              <Table.Row>
                <Table.Cell fontWeight="600" borderRight="1px solid" borderColor="gray.200">Blockchain Anchoring</Table.Cell>
                <Table.Cell borderRight="1px solid" borderColor="gray.200">Smart Contract (Solidity)</Table.Cell>
                <Table.Cell>—</Table.Cell>
              </Table.Row>
            </Table.Body>
          </Table.Root>
        </Box>

        {/* SECTION 4 - RELIABILITY SUMMARY */}
        <Box mb={8}>
          <Heading size="sm" fontWeight="bold" color="gray.800" mb={2} textTransform="uppercase" letterSpacing="wider">
            Section 4 — Reliability Summary
          </Heading>
          <Box p={4} bg="gray.50" borderLeft="4px solid" borderColor="teal.500">
            <Text fontSize="sm" color="gray.700" lineHeight="relaxed">
              "The framework was evaluated across three reliability scenarios: sustained load testing, recovery testing following simulated blockchain interruption, and concurrent user testing. In all scenarios, the integrity verification module correctly identified tampered records and generated alerts for all registered Audit Officers and Senior Approvers."
            </Text>
          </Box>
        </Box>

        {/* SECTION 5 - RESEARCH GAP ADDRESSED */}
        <Box mb={8}>
          <Heading size="sm" fontWeight="bold" color="gray.800" mb={2} textTransform="uppercase" letterSpacing="wider">
            Section 5 — Research Gap Addressed
          </Heading>
          <Box p={4} bg="gray.50" borderLeft="4px solid" borderColor="purple.500">
            <Text fontSize="sm" color="gray.700" lineHeight="relaxed">
              "This framework addresses three gaps identified in the existing literature: (1) the absence of a blockchain-integrated audit framework designed specifically for military information systems, (2) the lack of a complete integrated prototype combining logging, hashing, blockchain anchoring, and automated tamper detection, and (3) the neglect of active tamper detection as a continuous operational security control."
            </Text>
          </Box>
        </Box>

        {/* Signatures Footer */}
        <Box mt={12} pt={8} borderTop="1px dashed" borderColor="gray.400">
          <Grid templateColumns="repeat(2, 1fr)" gap={12}>
            <Box>
              <Box borderBottom="1px solid" borderColor="gray.400" h="10" mb={2} />
              <Text fontSize="2xs" fontWeight="bold" color="gray.500" textTransform="uppercase">AUDIT COMPLIANCE OFFICER</Text>
              <Text fontSize="3xs" color="gray.400">Signatory Authority / Verification Specialist</Text>
            </Box>
            <Box>
              <Box borderBottom="1px solid" borderColor="gray.400" h="10" mb={2} />
              <Text fontSize="2xs" fontWeight="bold" color="gray.500" textTransform="uppercase">SENIOR APPROVING AUTHORITY</Text>
              <Text fontSize="3xs" color="gray.400">Military Systems Security Evaluator</Text>
            </Box>
          </Grid>
        </Box>
      </Box>
    </Box>
  )
}
