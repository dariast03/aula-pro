import { desc, eq } from "drizzle-orm"
import { CircleAlertIcon, LoaderCircleIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { useCallback, useEffect, useState, type FormEvent } from "react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { getDb, reopenDb, subscribeDbChange, type AppDatabase } from "@/lib/db"
import { formatDbError } from "@/lib/db/errors"
import { todos, type Todo } from "@/lib/db/schema"

interface TodoPanelProps {
  toastPosition?: "bottom-left" | "bottom-right" | "bottom-center"
}

export function TodoPanel({ toastPosition = "bottom-center" }: TodoPanelProps) {
  const [db, setDb] = useState<AppDatabase | null>(null)
  const [status, setStatus] = useState<"connecting" | "ready" | "error">("connecting")
  const [fatalError, setFatalError] = useState<string | null>(null)
  const [items, setItems] = useState<Todo[]>([])
  const [newTitle, setNewTitle] = useState("")
  const [busy, setBusy] = useState(false)
  const [latencyMs, setLatencyMs] = useState<number | null>(null)

  const notifyError = useCallback(
    (message: string) => {
      console.error(`[todos] ${message}`)
      toast.error(message, { position: toastPosition })
    },
    [toastPosition]
  )

  const refreshItems = useCallback(async (database: AppDatabase) => {
    const rows = await database.select().from(todos).orderBy(desc(todos.id))
    setItems(rows)
  }, [])

  const activate = useCallback(
    async (database: AppDatabase) => {
      setDb(database)
      setStatus("ready")
      setFatalError(null)
      try {
        await refreshItems(database)
      } catch (err) {
        notifyError(formatDbError(err))
      }
    },
    [notifyError, refreshItems]
  )

  useEffect(() => {
    let cancelled = false

    getDb()
      .then((database) => {
        if (!cancelled) void activate(database)
      })
      .catch((err) => {
        console.error("[todos] fallo al iniciar la base de datos:", err)
        if (!cancelled) {
          setFatalError(formatDbError(err))
          setStatus("error")
        }
      })

    const unsubscribe = subscribeDbChange(() => {
      getDb()
        .then((database) => {
          if (!cancelled) void activate(database)
        })
        .catch((err) => {
          console.error("[todos] fallo al cambiar de modo:", err)
          if (!cancelled) {
            setFatalError(formatDbError(err))
            setStatus("error")
          }
        })
    })

    return () => {
      cancelled = true
      unsubscribe()
    }
  }, [activate])

  const runTimed = useCallback(
    async (operation: () => Promise<unknown>, successMessage?: string): Promise<boolean> => {
      if (!db || busy) return false
      setBusy(true)
      const startedAt = performance.now()
      try {
        await operation()
        setLatencyMs(Math.round(performance.now() - startedAt))
        if (successMessage) toast.success(successMessage, { position: toastPosition })
        await refreshItems(db)
        return true
      } catch (err) {
        notifyError(formatDbError(err))
        return false
      } finally {
        setBusy(false)
      }
    },
    [busy, db, notifyError, refreshItems, toastPosition]
  )

  async function handleAddTodo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const title = newTitle.trim()
    if (!title || busy) return
    setNewTitle("")
    await runTimed(() => db!.insert(todos).values({ title }), "Todo añadido")
  }

  async function handleToggleTodo(item: Todo) {
    await runTimed(() =>
      db!.update(todos).set({ completed: !item.completed }).where(eq(todos.id, item.id))
    )
  }

  async function handleDeleteTodo(item: Todo) {
    await runTimed(() => db!.delete(todos).where(eq(todos.id, item.id)), "Todo eliminado")
  }

  async function handleRetry() {
    setStatus("connecting")
    setFatalError(null)
    try {
      await reopenDb().then((database) => activate(database))
    } catch (err) {
      console.error("[todos] fallo al reintentar:", err)
      setFatalError(formatDbError(err))
      setStatus("error")
    }
  }

  const pendingCount = items.filter((item) => !item.completed).length

  return (
    <Card className="h-full gap-0 py-0">
      <CardHeader className="border-b px-5 py-4">
        <div className="flex items-center justify-between gap-2">
          <CardTitle className="text-base">Todos · Drizzle ORM</CardTitle>
          <Badge variant={status === "ready" ? "secondary" : "outline"}>{status}</Badge>
        </div>
        <CardDescription>
          Escrituras locales instantáneas sobre un único archivo SQLite
        </CardDescription>
      </CardHeader>

      <CardContent className="flex min-h-80 flex-1 flex-col gap-4 p-5">
        {fatalError ? (
          <div className="flex flex-1 flex-col items-start gap-3 rounded-md border border-destructive/40 bg-destructive/10 p-4 text-sm">
            <p className="flex items-center gap-2 font-medium text-destructive">
              <CircleAlertIcon className="size-4 shrink-0" />
              No se pudo abrir la base de datos
            </p>
            <pre className="max-h-40 w-full overflow-auto text-xs break-all whitespace-pre-wrap">
              {fatalError}
            </pre>
            <Button size="sm" variant="outline" onClick={() => void handleRetry()}>
              Reintentar
            </Button>
          </div>
        ) : status !== "ready" ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-2 text-sm text-muted-foreground">
            <LoaderCircleIcon className="size-6 animate-spin" />
            Abriendo base de datos local…
          </div>
        ) : (
          <>
            <form className="flex gap-2" onSubmit={(e) => void handleAddTodo(e)}>
              <Input
                placeholder="Nuevo todo…"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
              />
              <Button type="submit" disabled={busy || !newTitle.trim()}>
                <PlusIcon />
                Añadir
              </Button>
            </form>

            {items.length === 0 ? (
              <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
                Sin todos todavía. Añade uno arriba.
              </div>
            ) : (
              <ul className="flex max-h-96 flex-1 flex-col gap-1 overflow-y-auto pr-1">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className="group flex items-center gap-3 rounded-md border px-3 py-2 text-sm"
                  >
                    <Checkbox
                      checked={item.completed}
                      onCheckedChange={() => void handleToggleTodo(item)}
                    />
                    <span className={item.completed ? "flex-1 line-through opacity-50" : "flex-1"}>
                      {item.title}
                    </span>
                    <Button
                      aria-label={`Eliminar ${item.title}`}
                      className="opacity-0 transition-opacity group-hover:opacity-100"
                      size="icon"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => void handleDeleteTodo(item)}
                    >
                      <Trash2Icon />
                    </Button>
                  </li>
                ))}
              </ul>
            )}

            <div className="flex items-center justify-between border-t pt-3 text-xs text-muted-foreground">
              <span>
                {items.length} total · {pendingCount} pendientes
              </span>
              <span>{latencyMs !== null ? `última operación ${latencyMs} ms` : ""}</span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
