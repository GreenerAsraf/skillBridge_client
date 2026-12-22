'use client'

import { useEffect, useState } from 'react'
import { apiFetch } from '@/lib/api'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Clock } from 'lucide-react'

type Payment = {
  id: string
  amount: number
  status: string
  transactionId: string
}

type Booking = {
  id: string
  status: string
  date?: string
  startTime?: string
  endTime?: string
  scheduledAt?: string
  student?: { name: string; email?: string }
  tutor?: { user?: { name: string } }
  payment?: Payment | null
}

const statusStyle: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-700',
  CONFIRMED: 'bg-blue-100 text-blue-700',
  COMPLETED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-red-100 text-red-700',
}

const paymentStatusStyle: Record<string, string> = {
  SUCCESS: 'bg-emerald-100 text-emerald-700',
  PENDING: 'bg-amber-100 text-amber-700',
  FAILED: 'bg-red-100 text-red-700',
  CANCELLED: 'bg-slate-200 text-slate-700',
}

export default function AdminBookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    apiFetch<{ data: Booking[] }>('/api/admin/bookings')
      .then((r) => setBookings(r.data ?? []))
      .catch((err: any) => setError(err?.message ?? 'Failed to load bookings'))
      .finally(() => setLoading(false))
  }, [])

  const totalPaidRevenue = bookings.reduce((sum, b) => {
    if (b.payment?.status === 'SUCCESS') {
      return sum + (b.payment.amount ?? 0)
    }
    return sum
  }, 0)

  return (
    <div className='space-y-6'>
      <div className='flex flex-wrap items-center justify-between gap-4'>
        <h1 className='text-2xl font-bold'>All Bookings & Payments</h1>
        <div className='rounded-lg border bg-card px-4 py-2 text-sm'>
          <span className='text-muted-foreground mr-2'>Total Paid Revenue:</span>
          <span className='font-semibold text-emerald-600'>৳{totalPaidRevenue.toLocaleString()}</span>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className='text-base'>Booking & Payment Records</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className='text-sm text-muted-foreground'>Loading…</p>
          ) : error ? (
            <p className='text-sm text-red-500'>{error}</p>
          ) : bookings.length === 0 ? (
            <p className='text-sm text-muted-foreground'>No bookings yet.</p>
          ) : (
            <div className='overflow-x-auto'>
              <table className='w-full text-sm'>
                <thead>
                  <tr className='border-b text-muted-foreground text-xs'>
                    <th className='text-left py-2 pr-4'>Student</th>
                    <th className='text-left py-2 pr-4'>Tutor</th>
                    <th className='text-left py-2 pr-4'>Date</th>
                    <th className='text-left py-2 pr-4'>Booking Status</th>
                    <th className='text-left py-2 pr-4'>Amount</th>
                    <th className='text-left py-2 pr-4'>Payment Status</th>
                    <th className='text-left py-2'>Transaction ID</th>
                  </tr>
                </thead>
                <tbody className='divide-y'>
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td className='py-2.5 pr-4 font-medium'>{b.student?.name ?? '—'}</td>
                      <td className='py-2.5 pr-4 text-muted-foreground'>{b.tutor?.user?.name ?? '—'}</td>
                      <td className='py-2.5 pr-4 text-muted-foreground'>
                        <span className='flex items-center gap-1'>
                          <Clock className='h-3 w-3' />
                          {b.date
                            ? `${new Date(b.date).toLocaleDateString(undefined, { dateStyle: 'medium' })}${b.startTime ? ` · ${b.startTime}` : ''}`
                            : b.scheduledAt
                            ? new Date(b.scheduledAt).toLocaleString()
                            : '—'}
                        </span>
                      </td>
                      <td className='py-2.5 pr-4'>
                        <span className={`text-xs rounded-full px-2.5 py-0.5 font-medium ${statusStyle[b.status] ?? 'bg-muted text-foreground'}`}>
                          {b.status}
                        </span>
                      </td>
                      <td className='py-2.5 pr-4 font-medium'>
                        {b.payment ? `৳${b.payment.amount}` : '—'}
                      </td>
                      <td className='py-2.5 pr-4'>
                        {b.payment ? (
                          <span className={`text-xs rounded-full px-2.5 py-0.5 font-medium ${paymentStatusStyle[b.payment.status] ?? 'bg-muted text-foreground'}`}>
                            {b.payment.status}
                          </span>
                        ) : (
                          <span className='text-xs text-muted-foreground'>Unpaid</span>
                        )}
                      </td>
                      <td className='py-2.5 text-xs font-mono text-muted-foreground'>
                        {b.payment?.transactionId ?? '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
