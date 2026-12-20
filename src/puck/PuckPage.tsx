import { Render } from '@puckeditor/core/rsc';
import type { Config, Data } from '@puckeditor/core';
import { config, type PageMeta } from './config';

export function PuckPage({ data, meta }: { data: Data; meta: PageMeta }) {
  return <Render config={config as unknown as Config} data={data} metadata={meta} />;
}
