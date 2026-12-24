import { nextTag, type Fabric, type FabricNode } from './fabric'

export function showProblem(fabric: Fabric, rootTag: number, title: string, message: string, android: boolean): void {
  const color = (argb: number): number => (android ? argb | 0 : argb >>> 0)
  const node = (view: string, props: object, children: FabricNode[] = []): FabricNode => {
    const made = fabric.createNode(nextTag(), view, rootTag, props, {})
    for (const child of children) fabric.appendChild(made, child)
    return made
  }
  const text = (value: string, props: object): FabricNode => node('Paragraph', props, [node('RawText', { text: value })])

  const screen = node('View', { height: '100%', backgroundColor: color(0xff180407), paddingTop: 72 }, [
    text(title, {
      color: color(0xffffffff),
      fontSize: 22,
      fontWeight: '700',
      marginLeft: 20,
      marginRight: 20,
      marginBottom: 12,
    }),
    node('ScrollView', { flexGrow: 1, flexShrink: 1, flexDirection: 'column', overflow: 'scroll' }, [
      node('View', { collapsable: false, paddingLeft: 20, paddingRight: 20, paddingBottom: 48 }, [
        text(message, {
          color: color(0xffffb3bd),
          fontSize: 13,
          lineHeight: 19,
          fontFamily: android ? 'monospace' : 'Menlo',
          selectable: true,
        }),
      ]),
    ]),
  ])
  const set = fabric.createChildSet(rootTag)
  fabric.appendChildToSet(set, screen)
  fabric.completeRoot(rootTag, set)
}
