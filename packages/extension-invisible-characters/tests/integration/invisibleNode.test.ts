import { getSchema } from '@tiptap/core'
import Document from '@tiptap/extension-document'
import { InvisibleNode, ParagraphNode } from '@tiptap/extension-invisible-characters'
import Paragraph from '@tiptap/extension-paragraph'
import Text from '@tiptap/extension-text'
import { DecorationSet } from '@tiptap/pm/view'
import { describe, expect, it, vi } from 'vite-plus/test'

describe('InvisibleNode', () => {
  const schema = getSchema([Document, Paragraph, Text])
  const doc = schema.node('doc', null, [schema.node('paragraph'), schema.node('paragraph')])

  it('adds all paragraph markers to an empty set in one call', () => {
    const add = vi.spyOn(DecorationSet.prototype, 'add')

    try {
      const builder = new ParagraphNode()
      const result = builder.createDecoration(0, doc.content.size, doc, DecorationSet.empty)

      expect(result.find().map(widget => widget.from)).toEqual([1, 3])
      expect(add).toHaveBeenCalledTimes(1)
    } finally {
      add.mockRestore()
    }
  })

  it('batches markers alongside an existing key and preserves markers outside an update', () => {
    const other = new InvisibleNode({
      type: 'other',
      predicate: node => node.isTextblock,
    })
    const initial = other.createDecoration(0, 2, doc, DecorationSet.empty)
    const builder = new ParagraphNode()
    const add = vi.spyOn(DecorationSet.prototype, 'add')

    try {
      const result = builder.createDecoration(0, doc.content.size, doc, initial)

      expect(add).toHaveBeenCalledTimes(1)

      const refreshed = builder.createDecoration(0, 2, doc, result)

      expect(refreshed.find().map(widget => [widget.from, widget.spec.key])).toEqual([
        [1, 'other'],
        [1, 'paragraph'],
        [3, 'paragraph'],
      ])
    } finally {
      add.mockRestore()
    }
  })

  it('keeps one marker when custom positions overlap and preserves other keys', () => {
    const builder = new InvisibleNode({
      type: 'custom',
      predicate: node => node.isTextblock,
      position: () => 1,
    })
    const first = builder.createDecoration(0, doc.content.size, doc, DecorationSet.empty)

    expect(first.find()).toHaveLength(1)

    const withParagraphs = new ParagraphNode().createDecoration(0, doc.content.size, doc, first)
    const refreshed = builder.createDecoration(0, doc.content.size, doc, withParagraphs)

    expect(
      refreshed
        .find()
        .map(widget => widget.spec.key)
        .sort(),
    ).toEqual(['custom', 'paragraph', 'paragraph'])
  })
})
