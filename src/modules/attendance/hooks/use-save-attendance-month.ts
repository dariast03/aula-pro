import { useMutation, useQueryClient } from "@tanstack/react-query"

import { coursesKeys } from "@/modules/courses/lib/query-keys"

import { saveAttendanceMonth } from "../lib/api"
import { attendanceKeys } from "../lib/query-keys"
import type { AttendanceDelete, AttendanceUpsert } from "../lib/types"

interface SaveAttendanceMonthInput {
  courseId: number
  fromIso: string
  toIso: string
  upserts: AttendanceUpsert[]
  deletes: AttendanceDelete[]
}

export function useSaveAttendanceMonth() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: SaveAttendanceMonthInput) =>
      saveAttendanceMonth({ upserts: input.upserts, deletes: input.deletes }),
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({
        queryKey: attendanceKeys.month(variables.courseId, variables.fromIso, variables.toIso),
      })
      // La página diaria de asistencia (módulo courses) lee estos mismos registros.
      void queryClient.invalidateQueries({
        queryKey: coursesKeys.attendanceCourseRoot(variables.courseId),
      })
      void queryClient.invalidateQueries({
        queryKey: coursesKeys.attendanceHistory(variables.courseId),
      })
    },
  })
}
