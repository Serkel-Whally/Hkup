import AdminApp from "../../components/admin-app";

export default async function OrderDetailPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  return <AdminApp initialSection="order-detail" orderId={orderId} />;
}
