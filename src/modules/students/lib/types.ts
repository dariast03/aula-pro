export interface StudentRow {
  id: number
  firstName: string
  lastName: string
  motherLastName: string | null
  documentNumber: string | null
  rude: string | null
  sex: string | null
  deletedAt: string | null
  createdAt: string
}

export interface StudentInput {
  firstName: string
  lastName: string
  motherLastName: string | null
  documentNumber: string | null
  rude: string | null
  sex: string | null
}
