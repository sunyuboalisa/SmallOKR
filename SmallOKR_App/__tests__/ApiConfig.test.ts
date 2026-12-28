import {API_BASE_URL} from '@env';
import {defaultBusinessUrl, userServiceUrl, requestBaseUrl, restoredBusinessUrl} from '../src/common/ApiConfig';

test('keeps user requests on the account gateway while business uses the selected space', () => {
  expect(requestBaseUrl('/api/v1/user/signin', 'http://internal:8100')).toBe(userServiceUrl);
  expect(requestBaseUrl('/api/v1/user/tenants', 'http://internal:8100')).toBe(userServiceUrl);
  expect(requestBaseUrl('/api/v1/todo/get', 'http://internal:8100')).toBe('http://internal:8100');
  expect(requestBaseUrl('/target-service/api/v1/target/get', 'http://internal:8100')).toBe('http://internal:8100');
});

test('explicit profile replaces a saved address while legacy profiles retain it', () => {
  const savedUrl = 'http://old-internal:8100';
  expect(restoredBusinessUrl(savedUrl)).toBe(API_BASE_URL ? defaultBusinessUrl : savedUrl);
  expect(restoredBusinessUrl()).toBe(defaultBusinessUrl);
});

if (require('node:process').env.APP_ENV === 'local') {
  test('local mode replaces a remembered external gateway for both services', () => {
    const space = restoredBusinessUrl('https://previous.example.com');
    expect(space).toBe('http://localhost:8080');
    expect(requestBaseUrl('/api/v1/user/signin', space)).toBe(space);
    expect(requestBaseUrl('/target-service/api/v1/target/get', space)).toBe(space);
  });
}
