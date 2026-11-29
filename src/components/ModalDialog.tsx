import React, { useEffect, useId, useRef } from 'react'

interface ModalDialogProps {
  open: boolean
  title: string
  onClose: () => void
  closeOnBackdrop?: boolean
  children: React.ReactNode
}

/**
 * 基于原生 <dialog> 的无障碍模态弹窗封装
 * - 严禁添加 role="dialog" 或 aria-modal（原生 showModal 已自带）
 * - 支持 closedby="any" 声明式点击外部关闭，并为不支持 closedby 的浏览器提供边界回退
 */
export const ModalDialog: React.FC<ModalDialogProps> = ({
  open,
  title,
  onClose,
  closeOnBackdrop = true,
  children,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    const handleClose = () => {
      dialog.returnValue = ''
      if (open) {
        onClose()
      }
    }

    dialog.addEventListener('close', handleClose)

    // 不支持 HTMLDialogElement.prototype.closedBy 时的点击遮罩关闭回退
    let cleanupBackdrop: (() => void) | undefined
    if (closeOnBackdrop && !('closedBy' in HTMLDialogElement.prototype)) {
      const handleBackdropClick = (event: MouseEvent) => {
        if (event.target !== dialog) return
        const rect = dialog.getBoundingClientRect()
        const inside =
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width
        if (!inside) {
          dialog.close()
        }
      }
      dialog.addEventListener('click', handleBackdropClick)
      cleanupBackdrop = () => dialog.removeEventListener('click', handleBackdropClick)
    }

    return () => {
      dialog.removeEventListener('close', handleClose)
      cleanupBackdrop?.()
    }
  }, [open, onClose, closeOnBackdrop])

  return (
    <dialog
      ref={dialogRef}
      className="zj-dialog"
      aria-labelledby={titleId}
      {...({ closedby: closeOnBackdrop ? 'any' : 'closerequest' } as Record<string, string>)}
    >
      <div className="zj-dialog-header">
        <h1 id={titleId} className="zj-dialog-title">
          {title}
        </h1>
        <button
          type="button"
          className="zj-dialog-close"
          onClick={() => dialogRef.current?.close()}
          aria-label="关闭窗口"
        >
          ×
        </button>
      </div>
      <div className="zj-dialog-body">{children}</div>
    </dialog>
  )
}
