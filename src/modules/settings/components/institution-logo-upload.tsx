import { ImagePlusIcon, XIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { formatBytes, useFileUpload } from "@/hooks/use-file-upload"
import { cn } from "@/lib/utils"

interface InstitutionLogoUploadProps {
  maxSize?: number
  className?: string
  defaultLogo?: string | null
  disabled?: boolean
  onFileChange?: (file: File | null) => void
}

export function InstitutionLogoUpload({
  maxSize = 2 * 1024 * 1024,
  className,
  defaultLogo,
  disabled = false,
  onFileChange,
}: InstitutionLogoUploadProps) {
  const [{ files, isDragging, errors }, actions] = useFileUpload({
    maxFiles: 1,
    maxSize,
    accept: "image/*",
    multiple: false,
    onFilesChange: (files) => {
      const file = files[0]?.file
      onFileChange?.(file instanceof File ? file : null)
    },
  })

  const {
    removeFile,
    handleDragEnter,
    handleDragLeave,
    handleDragOver,
    handleDrop,
    openFileDialog,
    getInputProps,
  } = actions

  const currentFile = files[0]
  const previewUrl = currentFile?.preview || defaultLogo || null

  const handleRemove = () => {
    if (currentFile) removeFile(currentFile.id)
  }

  return (
    <div className={cn("flex flex-col items-center gap-4", className)}>
      <div className="relative">
        <button
          type="button"
          disabled={disabled}
          aria-label="Subir logo"
          className={cn(
            "group/logo relative flex size-28 cursor-pointer items-center justify-center overflow-hidden rounded-xl border border-dashed transition-colors",
            isDragging
              ? "border-primary bg-primary/5"
              : "border-muted-foreground/25 hover:border-muted-foreground/40",
            previewUrl && "border-solid",
            disabled && "cursor-not-allowed opacity-60"
          )}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          onClick={() => {
            if (!disabled) openFileDialog()
          }}
        >
          <input {...getInputProps({ disabled })} className="sr-only" />
          {previewUrl ? (
            <img
              src={previewUrl}
              alt="Logo de la institución"
              className="h-full w-full object-contain p-1"
            />
          ) : (
            <div className="flex flex-col items-center gap-1 text-muted-foreground">
              <ImagePlusIcon className="size-6" />
              <span className="text-xs">Subir logo</span>
            </div>
          )}
        </button>

        {currentFile && (
          <Button
            size="icon"
            variant="outline"
            onClick={handleRemove}
            disabled={disabled}
            className="absolute inset-e-0.5 top-0.5 z-10 size-6 rounded-full dark:bg-zinc-800 hover:dark:bg-zinc-700"
            aria-label="Quitar logo"
          >
            <XIcon className="size-3.5" />
          </Button>
        )}
      </div>

      <div className="space-y-0.5 text-center">
        <p className="text-sm font-medium">
          {currentFile
            ? "Logo listo para guardar"
            : defaultLogo
              ? "Logo actual"
              : "Sube el logo de tu institución"}
        </p>
        <p className="text-xs text-muted-foreground">PNG, JPG, WEBP hasta {formatBytes(maxSize)}</p>
      </div>

      {errors.length > 0 ? <p className="text-sm text-destructive">{errors[0]}</p> : null}
    </div>
  )
}
