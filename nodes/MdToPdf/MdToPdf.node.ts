import type {
    IExecuteFunctions,
    INodeExecutionData,
    INodeType,
    INodeTypeDescription,
} from 'n8n-workflow';
import {NodeConnectionTypes, NodeOperationError} from 'n8n-workflow';
/* eslint-disable @n8n/community-nodes/no-restricted-imports */
import {mdToPdf} from 'md-to-pdf';

export class MdToPdf implements INodeType {
    description: INodeTypeDescription = {
        displayName: 'Markdown to PDF',
        name: 'mdToPdf',
        icon: undefined,
        group: ['transform'],
        version: 1,
        description: 'Convert content formatted in markdown into a PDF file.',
        defaults: {
            name: 'MdToPdf',
        },
        inputs: [NodeConnectionTypes.Main],
        outputs: [NodeConnectionTypes.Main],
        usableAsTool: true,
        properties: [
            {
                displayName: 'Filename',
                name: 'filename',
                type: 'string',
                default: 'document',
                placeholder: 'my-document',
                description: 'Name of the PDF file (without extension)',
            },
            {
                displayName: 'Markdown Content',
                name: 'mdContent',
                type: 'string',
                typeOptions: {
                    rows: 3
                },
                default: '',
                placeholder: '# Document Title\n\nYour content here...',
                description: 'Markdown content to convert into a PDF file',
            },
        ],
    };

    async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
        const items = this.getInputData();
        const returnData: INodeExecutionData[] = [];

        let mdContent: string;
        let filename: string;

        for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
            try {
                mdContent = this.getNodeParameter('mdContent', itemIndex, '') as string;
                filename = this.getNodeParameter('filename', itemIndex, 'default') as string;
                filename += '.pdf';

                // generate PDF
                const pdf = await mdToPdf({content: mdContent});
                const binaryData = await this.helpers.prepareBinaryData(
                    Buffer.from(pdf.content), // TODO check why works only with this
                    filename,
                    'application/pdf'
                );

                returnData.push({
                    json: {
                        success: true,
                        filename: filename,
                        size: pdf.content.length,
                    },
                    binary: {
                        data: binaryData,
                    },
                    pairedItem: itemIndex,
                });

            } catch (error) {
                if (this.continueOnFail()) {
                    returnData.push({
                        json: {
                            error: error.message,
                            stack: error.stack,
                        },
                        pairedItem: itemIndex,
                    });
                } else {
                    if (error.context) {
                        error.context.itemIndex = itemIndex;
                        throw error;
                    }
                    throw new NodeOperationError(this.getNode(), error, {
                        itemIndex,
                    });
                }
            }
        }

        return [returnData];
    }
}