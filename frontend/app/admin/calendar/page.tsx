"use client"

import { useState, useEffect } from "react"
import { fetchAPI } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Calendar } from "@/components/ui/calendar"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { MapPin, Clock, Calendar as CalendarIcon, User, ArrowUpRight, AlertTriangle } from "lucide-react"
import Link from "next/link"
import { EventStatus } from "@/lib/types"

const statusColors: Record<EventStatus, string> = {
  pending: "bg-gray-100 text-gray-700 border-gray-300",
  survey: "bg-amber-100 text-amber-700 border-amber-300",
  deal: "bg-blue-100 text-blue-700 border-blue-300",
  running: "bg-orange-100 text-orange-700 border-orange-300",
  selesai: "bg-green-100 text-green-700 border-green-300",
  cancel: "bg-red-100 text-red-700 border-red-300",
}

export default function AdminCalendarPage() {
  const [date, setDate] = useState<Date | undefined>(new Date())
  const [events, setEvents] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchEvents()
  }, [])

  async function fetchEvents() {
    setLoading(true)
    try {
      const res = await fetchAPI('/events')
      if (res.success) {
        setEvents(res.data)
      }
    } catch (error) {
      console.error("Error fetching calendar events:", error)
    } finally {
      setLoading(false)
    }
  }

  const selectedDateEvents = events.filter(e => {
    if (!e.event_date || !date) return false
    const eventDate = new Date(e.event_date)
    return (
      eventDate.getDate() === date.getDate() &&
      eventDate.getMonth() === date.getMonth() &&
      eventDate.getFullYear() === date.getFullYear()
    )
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Calendar</h1>
        <p className="text-muted-foreground">Jadwal event dan booking</p>
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        <Card className="md:col-span-5 lg:col-span-4">
          <CardHeader>
            <CardTitle>Pilih Tanggal</CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Calendar
              mode="single"
              selected={date}
              onSelect={setDate}
              className="rounded-md border shadow"
            />
          </CardContent>
        </Card>

        <Card className="md:col-span-7 lg:col-span-8">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>
              Event pada {date?.toLocaleDateString("id-ID", { day: 'numeric', month: 'long', year: 'numeric' })}
            </CardTitle>
            <Badge variant="secondary">{selectedDateEvents.length} Event</Badge>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-[400px] pr-4">
              {loading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent" />
                </div>
              ) : selectedDateEvents.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-center">
                  <CalendarIcon className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium">Tidak ada event</h3>
                  <p className="text-muted-foreground mt-1">
                    Silakan pilih tanggal lain atau buat event baru
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedDateEvents.map((event) => {
                    const hasFallback = Boolean(event.allocation_notes)
                    const isRelay = hasFallback && String(event.allocation_notes).toLowerCase().includes("estafet")
                    return (
                      <Link
                        key={event.id}
                        href={`/admin/events/${event.id}`}
                        className="group block rounded-xl border border-border bg-card text-card-foreground p-4 shadow-sm hover:shadow-md hover:border-primary/40 transition-all relative overflow-hidden"
                      >
                        <div
                          className={`absolute left-0 top-0 bottom-0 w-1 ${
                            hasFallback
                              ? isRelay
                                ? "bg-blue-500"
                                : "bg-amber-500"
                              : "bg-primary"
                          }`}
                        />
                        <div className="pl-2 space-y-2.5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <h4 className="font-semibold text-base text-foreground group-hover:text-primary transition-colors truncate">
                                  {event.name}
                                </h4>
                                {hasFallback && (
                                  <Badge
                                    variant="outline"
                                    className={
                                      isRelay
                                        ? "bg-blue-50 text-blue-700 border-blue-200 text-[10px]"
                                        : "bg-amber-50 text-amber-700 border-amber-200 text-[10px]"
                                    }
                                  >
                                    {isRelay ? "Estafet Event" : "Pinjam Vendor"}
                                  </Badge>
                                )}
                              </div>
                              <p className="text-xs font-medium text-muted-foreground mt-0.5">
                                {event.type}
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <Badge variant="outline" className={`capitalize ${statusColors[event.status as EventStatus] || ""}`}>
                                {event.status}
                              </Badge>
                              <ArrowUpRight className="h-4 w-4 text-muted-foreground group-hover:text-primary transition-colors" />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-muted-foreground pt-1 border-t border-border/60">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <User className="h-3.5 w-3.5 text-primary/80 shrink-0" />
                              <span className="truncate font-medium text-foreground/80">
                                {event.client_name || "Admin"}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 min-w-0">
                              <MapPin className="h-3.5 w-3.5 text-primary/80 shrink-0" />
                              <span className="truncate">{event.location}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Clock className="h-3.5 w-3.5 text-primary/80 shrink-0" />
                              <span>
                                {event.start_time || "09:00"} – {event.end_time || "Selesai"}
                              </span>
                            </div>
                          </div>

                          {hasFallback && (
                            <div className="flex items-start gap-1.5 rounded-md bg-amber-50/70 border border-amber-200/80 px-2.5 py-1.5 text-[11px] text-amber-900">
                              <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0 mt-0.5" />
                              <span className="line-clamp-2">{event.allocation_notes}</span>
                            </div>
                          )}
                        </div>
                      </Link>
                    )
                  })}
                </div>
              )}
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
