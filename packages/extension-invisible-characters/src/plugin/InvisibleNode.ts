import type { Node as PMNode } from '@tiptap/pm/model'
import type { Decoration, DecorationSet } from '@tiptap/pm/view'

import { createDecorationWidget } from './utils/create-decoration-widget.js'

export interface InvisibleNodeOptions {
  content?: string
  position?: (node: PMNode, pos: number) => number
  predicate: (value: PMNode) => boolean
  priority?: number
  type: string
}

/** Default position for nodes is always at the end of the node */
const defaultPosition = (node: PMNode, pos: number) => pos + node.nodeSize - 1

export class InvisibleNode {
  predicate: (value: PMNode) => boolean

  position: (node: PMNode, pos: number) => number

  content?: string

  type: string

  priority: number

  constructor(options: InvisibleNodeOptions) {
    this.predicate = options.predicate
    this.type = options.type
    this.position = options.position || defaultPosition
    this.content = options.content
    this.priority = options.priority || 100
  }

  createDecoration(from: number, to: number, doc: PMNode, decorations: DecorationSet) {
    // Custom positions can place several nodes at the same offset.
    const widgets = new Map<number, Decoration>()
    let remaining = decorations

    doc.nodesBetween(from, to, (node, pos) => {
      if (this.test(node)) {
        const decorationPosition = this.position(node, pos)
        const oldDecorations = remaining.find(
          decorationPosition,
          decorationPosition,
          spec => spec.key === this.type,
        )

        remaining = remaining.remove(oldDecorations)
        widgets.set(
          decorationPosition,
          createDecorationWidget(decorationPosition, this.type, this.content),
        )
      }
    })

    return widgets.size ? remaining.add(doc, [...widgets.values()]) : remaining
  }

  test(value: PMNode) {
    return this.predicate(value)
  }
}

export default InvisibleNode
