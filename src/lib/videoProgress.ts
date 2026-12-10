export function videoProgressCopy(status?: string) {
  if (status === "completed" || status === "storing")
    return { title: "완성된 영상을 준비하고 있어요", detail: "완성된 영상을 저장하고 불러오고 있어요." };
  if (status === "submitting")
    return { title: "영상 제작 접수를 확인하고 있어요", detail: "영상 업체에 같은 요청의 접수 상태를 확인하고 있어요. 새로 제작하지 않아도 돼요." };
  if (status === "processing")
    return { title: "사진 속 인물들이 움직이고 있어요!", detail: "영상 업체에서 제작 중이에요. 보통 약 2분 정도 걸려요." };
  return { title: "사진을 준비하고 있어요", detail: "사진을 살펴보고 가장 잘 나온 장면을 고르고 있어요." };
}
