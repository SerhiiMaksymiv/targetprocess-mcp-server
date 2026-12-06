import { JSDOM } from 'jsdom';
import { htmlNodeToMarkdown } from '../html.js'
import type { TpClient } from '../tp.js'
import type * as TP from '../types.js'
import { collectCardImages } from './images.js'

export async function handleGetTestPlanById(tp: TpClient, id: string) {
  const testPlan = await tp.getTestPlan<TP.TestPlan>(id);
  if (testPlan instanceof Error) {
    return {
      content: [{
        type: "text" as const,
        text: `Failed to get test plan id: ${id}\n Error: ${testPlan.message}`
      }],
    };
  }
  let description = '';
  if (testPlan.Description) {
    try {
      const dom = new JSDOM(`<html><body><div id="content">${testPlan.Description}</div></body></html>`);
      description = htmlNodeToMarkdown(dom.window.document.getElementById('content')) || '';
    }
    catch (error) {
      console.error('Error parsing test plan description:', error);
    }
  }
  const result = {
    id: testPlan.Id,
    name: testPlan.Name,
    description,
    entityState: testPlan.EntityState?.Name,
    project: testPlan.Project?.Name,
    linkedUserStory: testPlan.LinkedUserStory?.Name,
    linkedAssignable: testPlan.LinkedAssignable?.Name,
    createDate: testPlan.CreateDate,
    modifyDate: testPlan.ModifyDate,
    imagesFound: 0,
  };

  const { foundCount, images } = await collectCardImages(tp, id, testPlan.Description || '');
  result.imagesFound = foundCount;

  return {
    content: [{ type: 'text' as const, text: JSON.stringify(result) }, ...images],
  };
}
