import { useParams } from 'react-router-dom';
import Layout from '../../components/Layout';
import BottomNav from '../../components/BottomNav';
import ChatWindow from '../../components/ChatWindow';
import { useAuth } from '../../hooks/useAuth';

export default function VendorChat() {
  const { chatId } = useParams();
  const { user } = useAuth();

  return (
    <Layout role="vendor">
      <BottomNav role="vendor" />
      <div className="h-[calc(100vh-8rem)]">
        <ChatWindow
          chatId={chatId}
          userId={user?.id}
          userType="vendor"
        />
      </div>
    </Layout>
  );
}
