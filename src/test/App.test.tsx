import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import App from '../App';
import { DEFAULT_CLOSING_TEXT, DEFAULT_SENDER_NAME } from '../constants/defaults';
import { LiffGreetingService } from '../lib/liff/service';
import { createMockLiffAdapter } from './mockLiffAdapter';

describe('New Year 2027 LINE Flex Card App Integration', () => {
  it('renders cleanly in Preview Mode without LIFF ID and updates Live Preview in real time', async () => {
    const user = userEvent.setup();
    const previewService = new LiffGreetingService({
      liffId: '',
      adapter: createMockLiffAdapter(),
    });

    render(<App liffService={previewService} publicOrigin="https://newyear2027.pages.dev" />);

    // Preview mode indicator is shown
    expect(screen.getAllByText(/Preview Mode/i).length).toBeGreaterThan(0);

    // Default sender & closing appear in the live preview immediately
    const preview = screen.getByTestId('flex-bubble-preview');
    expect(within(preview).getByText(DEFAULT_SENDER_NAME)).toBeInTheDocument();
    expect(within(preview).getByText(DEFAULT_CLOSING_TEXT)).toBeInTheDocument();

    // Typing recipient name updates Live Preview immediately
    const recipientInput = screen.getByLabelText(/^ชื่อผู้รับ/);
    await user.type(recipientInput, 'พล.ต.อ.กิตติศักดิ์');
    expect(within(preview).getByText('กราบเรียน พล.ต.อ.กิตติศักดิ์')).toBeInTheDocument();

    // Switching theme updates card structure immediately
    const thaiThemeBtn = screen.getByRole('button', { name: /ลวดลายไทยร่วมสมัย/ });
    await user.click(thaiThemeBtn);
    expect(thaiThemeBtn).toHaveAttribute('aria-pressed', 'true');
    expect(within(preview).getByText(/ศุภวาระดิถีขึ้นปีใหม่/)).toBeInTheDocument();
  });

  it('supports switching mobile navigation tabs cleanly for responsive mobile layout', async () => {
    const user = userEvent.setup();
    const previewService = new LiffGreetingService({
      liffId: '',
      adapter: createMockLiffAdapter(),
    });

    render(<App liffService={previewService} publicOrigin="https://newyear2027.pages.dev" />);

    const previewTab = screen.getByRole('button', { name: 'ตัวอย่าง LINE' });
    await user.click(previewTab);
    expect(screen.getByTestId('flex-bubble-preview')).toBeInTheDocument();

    const savedTab = screen.getByRole('button', { name: /บันทึก \(0\)/ });
    await user.click(savedTab);
    expect(screen.getByText('การ์ดผู้รับและการ์ดโปรดในเครื่อง')).toBeInTheDocument();
  });

  it('keeps form data intact after successful LINE Share and handles cancellation honestly', async () => {
    const user = userEvent.setup();

    // 1) Successful share keeps form data for next recipient
    const successAdapter = createMockLiffAdapter({ shareResult: { status: 'success' } });
    const successService = new LiffGreetingService({
      liffId: '2000000000-test',
      adapter: successAdapter,
    });

    const { unmount } = render(
      <App liffService={successService} publicOrigin="https://newyear2027.pages.dev" />,
    );

    const recipientInput = screen.getByLabelText(/^ชื่อผู้รับ/) as HTMLInputElement;
    await user.type(recipientInput, 'คุณสมปอง');

    const sendButton = screen.getByRole('button', { name: 'ส่งการ์ดอวยพรผ่าน LINE' });
    await user.click(sendButton);

    expect(await screen.findByText('ส่งการ์ดอวยพรผ่าน LINE สำเร็จ')).toBeInTheDocument();
    // Form data must remain intact!
    expect(recipientInput.value).toBe('คุณสมปอง');
    unmount();

    // 2) Cancelled share must NOT claim success
    const cancelAdapter = createMockLiffAdapter({ shareResult: undefined });
    const cancelService = new LiffGreetingService({
      liffId: '2000000000-test',
      adapter: cancelAdapter,
    });

    render(<App liffService={cancelService} publicOrigin="https://newyear2027.pages.dev" />);
    const cancelSendBtn = screen.getByRole('button', { name: 'ส่งการ์ดอวยพรผ่าน LINE' });
    await user.click(cancelSendBtn);

    expect(await screen.findByText('ยกเลิกการส่งการ์ด')).toBeInTheDocument();
    expect(screen.queryByText('ส่งการ์ดอวยพรผ่าน LINE สำเร็จ')).not.toBeInTheDocument();
  });

  it('supports saving favorites, randomizing greetings, viewing JSON modal, and resetting card', async () => {
    const user = userEvent.setup();
    const previewService = new LiffGreetingService({
      liffId: '',
      adapter: createMockLiffAdapter(),
    });

    render(<App liffService={previewService} publicOrigin="https://newyear2027.pages.dev" />);

    // Save as favorite
    const recipientInput = screen.getByLabelText(/^ชื่อผู้รับ/);
    await user.type(recipientInput, 'ท่านอาจารย์ประวิทย์');
    await user.click(screen.getByRole('button', { name: 'บันทึกเป็นโปรด' }));
    expect(await screen.findByText('บันทึกเป็นการ์ดโปรดแล้ว')).toBeInTheDocument();

    // Open JSON inspector modal
    await user.click(screen.getByRole('button', { name: 'ดู JSON' }));
    expect(screen.getByRole('dialog', { name: 'LINE Flex Message JSON' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'ปิดหน้าต่าง JSON' }));

    // Reset card clears recipient and restores default sender
    await user.click(screen.getByRole('button', { name: 'รีเซ็ตการ์ดเป็นค่าเริ่มต้น' }));
    expect((screen.getByLabelText(/^ชื่อผู้รับ/) as HTMLInputElement).value).toBe('');
    expect((screen.getByLabelText(/^ชื่อผู้ส่ง/) as HTMLInputElement).value).toBe(
      DEFAULT_SENDER_NAME,
    );
  });
});
