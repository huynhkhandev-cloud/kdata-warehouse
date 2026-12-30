import { Handle, Position, type Node, type NodeProps } from '@xyflow/react'

export type FlowNodeData = {
  readonly glyph: string
  readonly group: string
  readonly title: string
  readonly detail: string
  readonly ready: boolean
  readonly state: string
}

export type StepFlowNode = Node<FlowNodeData, 'step'>

/** One step drawn on the canvas: what it does, on which data, and whether it is complete. */
export function FlowNode({ data, selected }: NodeProps<StepFlowNode>) {
  return (
    <div className="pl-node" data-selected={selected} data-state={data.state}>
      {data.group !== 'get' ? <Handle type="target" position={Position.Left} /> : null}
      <i className="pl-glyph" data-group={data.group} aria-hidden="true">
        {data.glyph}
      </i>
      <span>
        <b>{data.title}</b>
        <small data-ready={data.ready}>{data.detail}</small>
      </span>
      {data.group !== 'save' ? <Handle type="source" position={Position.Right} /> : null}
    </div>
  )
}
