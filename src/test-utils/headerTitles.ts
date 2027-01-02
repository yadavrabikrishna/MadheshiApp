import { screen } from '@testing-library/react-native';

interface TreeNode {
  type: string;
  props: Record<string, unknown>;
  children: (TreeNode | string)[] | null;
}

/** Titles of native stack headers that are in front (not covered or hidden). */
function nativeTitles(node: TreeNode | string, result: string[] = []) {
  if (typeof node === 'string' || node.props?.['aria-hidden'] === true) {
    return result;
  }
  if (
    node.type === 'RNSScreenStackHeaderConfig' &&
    node.props.hidden === false
  ) {
    result.push(String(node.props.title ?? ''));
  }
  node.children?.forEach(child => nativeTitles(child, result));
  return result;
}

/**
 * Every header title on the visible screen: JavaScript headers (headings) and
 * native stack headers, which role queries cannot see.
 */
export function headerTitles(): string[] {
  return [
    ...screen
      .queryAllByRole('heading')
      .map(node => node.props.children as string),
    ...nativeTitles(screen.toJSON() as unknown as TreeNode),
  ];
}
