// The baseline JPEG encoder only needs Buffer.from in a browser build.
export const Buffer = {from: input=>Uint8Array.from(input)};
