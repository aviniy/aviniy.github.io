// Keep the old category URL and both earlier post URLs working after a rename.
const previousId = 'galaxy-a-quantum-home-server';
const currentId = 'galaxy-a-quantum-selinux';

export const postRedirects = new Map([
  [`/lab/projects/${previousId}/`, currentId],
  [`/lab/posts/${previousId}/`, currentId],
  [`/posts/${previousId}/`, currentId],
]);
